// QA sheet for makcik() (composition H15Cast): every act, dazed 0 / 0.6, basket on / off, a walk strip with footprints (foot lock),
// close-ups of the hand on the door frame (peek / emerge), the basket, the empty sheath, the curry table prop, and a dark-pass strip.
// Render: COMP=H15Cast node scripts/bridge-stills.mjs out/horror15/cast_ "0" 1
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { makcik, MakcikOpt, MAKCIK_FRAME, frameFingers, rattanBasket, kariTable, enamelPlate, sizeFor, walkDistance, footPlant } from "./cast";

type C = CanvasRenderingContext2D;
type P2 = [number, number];
const label = (c: C, s: string, x: number, y: number, col = "#7a2a1a") => { c.fillStyle = col; c.font = "12px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const ground = (c: C, y: number, col = "rgba(120,80,50,0.5)") => { c.fillStyle = col; c.fillRect(0, y, 1080, 1.5); };

export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const K = Math.round(sizeFor("elder", "medium") * 0.22); // ~240 px
    const xs = (i: number) => 60 + i * 120;
    const M = (pp: Pal, x: number, y: number, H: number, pose: SidePose, o: MakcikOpt) => makcik(c, pp, x, y, H, pp.fig, pose, o);
    const box = (bx: number, by: number, w: number, h: number, s: string, fn: () => void, bg = p.wall2) => { c.save(); c.fillStyle = bg; c.fillRect(bx, by, w, h); c.beginPath(); c.rect(bx, by, w, h); c.clip(); fn(); c.restore(); c.strokeStyle = "#7a2a1a"; c.strokeRect(bx, by, w, h); label(c, s, bx + w / 2, by + h - 6); };
    const step = (x: number, y: number, w: number, h: number, pp = p) => { c.fillStyle = pp.wood; c.fillRect(x - w / 2, y, w, h); c.fillStyle = pp.wood2; c.fillRect(x - w / 2, y, w, 3); };
    // ---- row 1: every act (dazed 0, default basket)
    let y = 300; ground(c, y);
    M(p, xs(0), y, K, { walk: 1.2 }, { t, act: "walk" }); label(c, "walk", xs(0), y + 16);
    M(p, xs(1), y, K, {}, { t, act: "stand" }); label(c, "stand", xs(1), y + 16);
    M(p, xs(2), y, K, {}, { t, act: "search" }); label(c, "search", xs(2), y + 16);
    M(p, xs(3) + 20, y, K, {}, { t, act: "lost" }); label(c, "lost", xs(3) + 20, y + 16);
    step(xs(4) + 30, y - 0.16 * K, 0.4 * K, 0.16 * K); M(p, xs(4) + 20, y - 0.16 * K, K, {}, { t, act: "sit" }); label(c, "sit", xs(4) + 20, y + 16);
    M(p, xs(5) + 30, y, K, {}, { t, act: "peek" }); label(c, "peek", xs(5) + 30, y + 16);
    M(p, xs(6) + 40, y, K, { walk: 0.8 }, { t, act: "emerge" }); label(c, "emerge", xs(6) + 40, y + 16);
    M(p, xs(7) + 40, y, K, { dir: -1, walk: 2.0 }, { t, act: "walk" }); label(c, "walk dir-1", xs(7) + 40, y + 16);
    // ---- row 2: dazed 0.6 + basket on/off variants
    y = 580; ground(c, y);
    M(p, xs(0), y, K, {}, { t, act: "stand", dazed: 0.6 }); label(c, "stand dz.6", xs(0), y + 16);
    step(xs(1) + 30, y - 0.16 * K, 0.4 * K, 0.16 * K); M(p, xs(1) + 20, y - 0.16 * K, K, {}, { t, act: "sit", dazed: 0.6 }); label(c, "sit dz.6", xs(1) + 20, y + 16);
    step(xs(2) + 50, y - 0.16 * K, 0.4 * K, 0.16 * K); M(p, xs(2) + 40, y - 0.16 * K, K, {}, { t, act: "sit", dazed: 0.6, basket: true }); label(c, "sit dz.6 basket", xs(2) + 40, y + 16);
    M(p, xs(3) + 60, y, K, {}, { t, act: "lost", dazed: 0.6, basket: false }); label(c, "lost dz.6 nobasket", xs(3) + 60, y + 16);
    M(p, xs(4) + 70, y, K, { walk: 2.5 }, { t, act: "walk", basket: false }); label(c, "walk nobasket", xs(4) + 70, y + 16);
    M(p, xs(5) + 70, y, K, {}, { t, act: "search", basket: false }); label(c, "search nobasket", xs(5) + 70, y + 16);
    M(p, xs(6) + 80, y, K, {}, { t, act: "peek", basket: true, dazed: 0.6 }); label(c, "peek basket dz", xs(6) + 80, y + 16);
    M(p, xs(7) + 80, y, K, { walk: 3.0 }, { t, act: "emerge", basket: true }); label(c, "emerge basket", xs(7) + 80, y + 16);
    // ---- row 3: walk strip, 8 phases with footprints (red = far, blue = near) + lock test ghosted
    const Hh = Math.round(sizeFor("elder", "medium") * 0.17), wo = { age: "elder" as const, stride: 0.85 };
    y = 800; ground(c, y);
    for (let k = 0; k < 8; k++) {
      const ph = (k * Math.PI) / 4, cx = 60 + k * 128, fp = footPlant(ph, Hh, wo), wd = walkDistance(ph, Hh, wo);
      for (const [leg, colr] of [[fp.F, "rgba(200,40,30,0.85)"], [fp.B, "rgba(40,90,200,0.85)"]] as const) if (leg.contact) { c.fillStyle = colr; c.fillRect(cx + leg.ground - wd - 0.03 * Hh, y + 3, 0.12 * Hh, 4); }
      M(p, cx, y, Hh, { walk: ph }, { t: t + k * 0.1, act: "walk" }); label(c, `${k}/8`, cx + 20, y + 16);
    }
    box(8, 822, 1064, 150, "lock test: walk phases ghosted walking across (boots planted) | emerge stride .6", () => {
      const yy = 945, H3 = 115; ground(c, yy);
      for (let k = 0; k < 8; k++) { const ph = (k * Math.PI) / 4; c.globalAlpha = 0.3; M(p, 80 + walkDistance(ph, H3, wo), yy, H3, { walk: ph }, { t, act: "walk" }); }
      for (let k = 0; k < 6; k++) { const ph = (k * Math.PI) / 3; c.globalAlpha = 0.3; M(p, 640 + walkDistance(ph, H3, { age: "elder", stride: 0.6 }), yy, H3, { walk: ph }, { t, act: "emerge" }); }
      c.globalAlpha = 1;
    });
    // ---- row 4: close-ups: peek behind the frame (wall drawn over her, then the fingers), emerge hand on the jamb, basket, sheath
    const by = 980, bh = 330, bw = 262;
    box(8, by, bw, bh, "peek: wall hides her, fingers on the edge", () => {
      const H = 560, x0 = 8 + 60, y0 = by + bh + 300, d = 1;
      M(p, x0, y0, H, { breath: 1 }, { t, act: "peek" });
      const fx = x0 + d * MAKCIK_FRAME.peek[0] * H, fy = y0 - MAKCIK_FRAME.peek[1] * H;
      c.fillStyle = p.wood2; c.fillRect(8, by, fx - 8 - 6, bh); c.fillStyle = p.wood; c.fillRect(fx - 14, by, 14, bh); // wall + jamb
      frameFingers(c, p, fx - 2, fy, H, p.fig, -1);
    });
    box(278, by, bw, bh, "emerge: hand on the jamb, squint, hand at chest", () => {
      const H = 560, x0 = 278 + 150, y0 = by + bh + 260;
      const jx = x0 + MAKCIK_FRAME.emerge[0] * H; c.fillStyle = p.wood2; c.fillRect(278, by, jx - 278 + 6, bh); c.fillStyle = p.wood; c.fillRect(jx - 2, by, 16, bh);
      M(p, x0, y0, H, { walk: 0.6 }, { t, act: "emerge" });
    });
    box(548, by, bw, bh, "rattan basket + pucuk paku", () => {
      rattanBasket(c, p, 548 + 100, by + 50, 150, p.fig, { t, seed: 7 });
      c.fillStyle = p.wood; c.fillRect(548, by + 300, bw, 40); rattanBasket(c, p, 548 + 200, by + 300 - 0.98 * 80, 80, p.fig, { t, seed: 3, handle: false });
    });
    box(818, by, bw, bh, "empty parang sheath + belt + boots", () => {
      M(p, 818 + 150, by + bh + 120, 560, {}, { t, act: "lost", basket: false });
    });
    // ---- row 5: the curry table prop (lit) + enamel plate close + face close (dazed)
    const by2 = 1318, bh2 = 440;
    box(8, by2, 528, bh2, "kariTable: two plates, pot, steam (t=1.3 / 2.4 ghost)", () => {
      c.fillStyle = p.wood2; c.fillRect(8, by2 + 380, 528, 60);
      kariTable(c, p, 272, by2 + 390, 440, p.fig, { t });
    });
    box(544, by2, 260, bh2 / 2 - 4, "enamelPlate close", () => { c.fillStyle = p.wood; c.fillRect(544, by2 + 120, 260, 100); enamelPlate(c, p, 680, by2 + 130, 100, p.fig, { t }); });
    box(544, by2 + bh2 / 2 + 4, 260, bh2 / 2 - 4, "sit dazed .6 (medium)", () => { const yy = by2 + bh2 + 60; step(700, yy, 200, 80); M(p, 670, yy, 470, {}, { t, act: "sit", dazed: 0.6 }); });
    box(812, by2, 260, bh2, "face close: calm / dazed .6", () => {
      c.save(); c.beginPath(); c.rect(812, by2, 260, bh2 / 2); c.clip(); M(p, 812 + 20, by2 + 1090, 1100, {}, { t, act: "stand", basket: false }); c.restore();
      c.save(); c.beginPath(); c.rect(812, by2 + bh2 / 2, 260, bh2 / 2); c.clip(); M(p, 812 + 20, by2 + bh2 / 2 + 1090, 1100, {}, { t, act: "stand", dazed: 0.6, basket: false }); c.restore();
    });
    // ---- row 6: dark pass strip
    const pd = PAL.dark; c.fillStyle = pd.wall; c.fillRect(0, 1766, 1080, 154); y = 1905; ground(c, y, "rgba(90,110,150,0.5)");
    const Kd = Math.round(sizeFor("elder", "medium") * 0.12);
    M(pd, 60, y, Kd, { walk: 1.0 }, { t, act: "walk" }); M(pd, 150, y, Kd, {}, { t, act: "search" }); M(pd, 240, y, Kd, {}, { t, act: "lost", dazed: 0.6 });
    step(345, y - 0.16 * Kd, 0.4 * Kd, 0.16 * Kd, pd); M(pd, 335, y - 0.16 * Kd, Kd, {}, { t, act: "sit", dazed: 0.6 });
    M(pd, 430, y, Kd, {}, { t, act: "peek" }); M(pd, 520, y, Kd, { walk: 1.5 }, { t, act: "emerge" });
    kariTable(c, pd, 720, y, 170, pd.fig, { t });
    label(c, "DARK PASS", 1000, 1790, "#8aa0c8");
    void (null as unknown as Joints | P2);
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
