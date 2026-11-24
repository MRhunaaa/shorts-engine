// QA sheet for the Horror7 cast (composition H7Cast): every option, walk strips with footprints (foot lock), hand close-ups, kapcai
// details + rider, buluh, and a dark-pass strip. Render: COMP=H7Cast node scripts/bridge-stills.mjs out/horror7/cast_ "0" 1
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal } from "../horror1/paint";
import { mak, adik, kakak, orang, ustaz, polis, kapcai, buluh, sizeFor, walkDistance, footPlant, makWok, kapcaiRider } from "./cast";

type C = CanvasRenderingContext2D;
const label = (c: C, s: string, x: number, y: number, col = "#7a2a1a") => { c.fillStyle = col; c.font = "12px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const ground = (c: C, y: number, col = "rgba(120,80,50,0.5)") => { c.fillStyle = col; c.fillRect(0, y, 1080, 1.5); };
const wok = (c: C, p: Pal, x: number, y: number, H: number, d: 1 | -1 = 1) => {
  const w = makWok(x, y, H, d); c.fillStyle = p.ink; c.beginPath(); c.moveTo(w.x - w.r, w.y); c.quadraticCurveTo(w.x, w.y + w.r * 1.1, w.x + w.r, w.y); c.closePath(); c.fill();
  c.strokeStyle = p.ink; c.lineWidth = Math.max(2, H * 0.008); c.beginPath(); c.moveTo(w.x - d * w.r, w.y); c.lineTo(w.handle[0], w.handle[1]); c.stroke();
  c.fillStyle = p.wood2; c.fillRect(w.x - w.r * 1.2, w.y + w.r * 0.45, w.r * 2.4, H * 0.12); // stove
};
const sill = (c: C, p: Pal, x: number, y: number, H: number, d: 1 | -1 = 1) => { c.fillStyle = p.wood2; c.fillRect(x + d * 0.24 * H - (d < 0 ? 0.14 * H : 0), y - 0.6 * H, 0.14 * H, 0.025 * H); };

export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const K = 0.36, A = sizeFor("adult", "wide") * K, T = sizeFor("teen", "wide") * K;
    // ---- row 1: Mak acts + Adik options
    let y = 292; ground(c, y);
    const xs = (i: number) => 52 + i * 116;
    mak(c, p, xs(0), y, A, f, {}, { t, act: "stand" }); label(c, "mak stand", xs(0), y + 16);
    wok(c, p, xs(1), y, A); mak(c, p, xs(1), y, A, f, {}, { t, act: "cook" }); label(c, "cook", xs(1), y + 16);
    mak(c, p, xs(2), y, A, f, {}, { t, act: "worry" }); label(c, "worry", xs(2), y + 16);
    mak(c, p, xs(3), y, A, f, {}, { t, act: "pray" }); label(c, "pray", xs(3), y + 16);
    sill(c, p, xs(4), y, A); mak(c, p, xs(4), y, A, f, {}, { t, act: "window" }); label(c, "window", xs(4), y + 16);
    adik(c, p, xs(5), y, T, f, {}, { t, helmet: "head" }); label(c, "adik helmet", xs(5), y + 16);
    adik(c, p, xs(6), y, T, f, {}, { t, helmet: "hand" }); label(c, "hand", xs(6), y + 16);
    adik(c, p, xs(7), y, T, f, {}, { t, helmet: "none" }); label(c, "none", xs(7), y + 16);
    adik(c, p, xs(8) - 20, y, T, f, { posture: "kneesUp" }, { t, weak: 1, dazed: 1 }); label(c, "weak+dazed", xs(8), y + 16);
    // ---- row 2: Kakak + Orang
    y = 572; ground(c, y);
    kakak(c, p, xs(0), y, A, f, {}, { t, act: "stand" }); label(c, "kakak stand", xs(0), y + 16);
    kakak(c, p, xs(1), y, A, f, {}, { t, act: "listen" }); label(c, "listen", xs(1), y + 16);
    kakak(c, p, xs(2), y, A, f, {}, { t, act: "phone" }); label(c, "phone", xs(2), y + 16);
    kakak(c, p, xs(3), y, A, f, {}, { t, act: "pray" }); label(c, "pray", xs(3), y + 16);
    orang(c, p, xs(4), y, A, f, {}, { t, seed: 1, torch: true, role: "ayah" }); label(c, "ayah torch", xs(4), y + 16);
    for (let i = 0; i < 4; i++) { orang(c, p, xs(5 + i), y, A, f, {}, { t, seed: 2 + i * 3, torch: i % 2 === 0 }); label(c, `jiran s${2 + i * 3}`, xs(5 + i), y + 16); }
    // ---- row 3: Ustaz + Polis + stagger
    y = 852; ground(c, y);
    ustaz(c, p, xs(0), y, A, f, {}, { t, act: "stand", seed: 8 }); label(c, "ustaz stand", xs(0), y + 16);
    ustaz(c, p, xs(1), y, A, f, {}, { t, act: "azan", seed: 3 }); label(c, "azan", xs(1), y + 16);
    ustaz(c, p, xs(2), y, A, f, {}, { t, act: "point", seed: 8 }); label(c, "point", xs(2), y + 16);
    ustaz(c, p, xs(3), y, A, f, {}, { t, act: "pray", seed: 3 }); label(c, "pray", xs(3), y + 16);
    ustaz(c, p, xs(4), y, A, f, {}, { t, act: "stand", seed: 3, torch: true }); label(c, "stand torch", xs(4), y + 16);
    polis(c, p, xs(5), y, A, f, {}, { t, seed: 1, torch: true }); label(c, "polis torch", xs(5), y + 16);
    polis(c, p, xs(6), y, A, f, {}, { t, seed: 2 }); label(c, "vest", xs(6), y + 16);
    adik(c, p, xs(7) + 10, y, T, f, { walk: 1.1, gait: "stagger" }, { t, weak: 0.8, dazed: 0.6 }); label(c, "stagger", xs(7), y + 16);
    polis(c, p, xs(8), y, A, f, { dir: -1 }, { t, seed: 4 }); label(c, "dir -1", xs(8), y + 16);
    // ---- rows 4-5: walk strips (8 phases), footprints from footPlant (red = far, blue = near)
    const strip = (yy: number, who: "adik" | "mak") => {
      ground(c, yy); const age = who === "adik" ? "teen" as const : "adult" as const, Hh = sizeFor(age, "wide") * 0.25;
      for (let k = 0; k < 8; k++) {
        const ph = (k * Math.PI) / 4, cx = 70 + k * 130, fp = footPlant(ph, Hh, { age }), wd = walkDistance(ph, Hh, { age });
        for (const [leg, colr] of [[fp.F, "rgba(200,40,30,0.85)"], [fp.B, "rgba(40,90,200,0.85)"]] as const) if (leg.contact) c.fillStyle = colr, c.fillRect(cx + leg.ground - wd - 0.03 * Hh, yy + 3, 0.138 * Hh, 4);
        if (who === "adik") adik(c, p, cx, yy, Hh, f, { walk: ph }, { t: t + k * 0.1, helmet: "hand" }); else mak(c, p, cx, yy, Hh, f, { walk: ph }, { t: t + k * 0.1 });
        label(c, `${who} ${k}/8`, cx + 40, yy + 13);
      }
    };
    strip(1030, "adik"); strip(1222, "mak");
    // ---- row 6: hand close-ups (clipped boxes)
    const box = (bx: number, by: number, w: number, h: number, s: string, fn: () => void) => { c.save(); c.fillStyle = p.wall2; c.fillRect(bx, by, w, h); c.beginPath(); c.rect(bx, by, w, h); c.clip(); fn(); c.restore(); c.strokeStyle = "#7a2a1a"; c.strokeRect(bx, by, w, h); label(c, s, bx + w / 2, by + h - 6); };
    const HC = 1000;
    box(10, 1238, 345, 250, "mak stirring (sudip, wok)", () => { const x = 182 - 0.22 * HC, yy = 1360 + 0.7 * HC; wok(c, p, x, yy, HC); mak(c, p, x, yy, HC, f, {}, { t: 2.2, act: "cook" }); });
    box(367, 1238, 345, 250, "kakak phone", () => { const x = 540 - 0.15 * HC, yy = 1350 + 0.83 * HC; kakak(c, p, x, yy, HC, f, {}, { t, act: "phone" }); });
    box(724, 1238, 345, 250, "ustaz azan", () => { const x = 896 - 0.06 * HC, yy = 1380 + 0.88 * HC; ustaz(c, p, x, yy, HC, f, {}, { t, act: "azan", seed: 8 }); });
    // ---- row 7: kapcai details + rider + buluh
    y = 1742; ground(c, y);
    kapcai(c, p, 75, y, 180, f, { t, headlight: 1, tail: 1, basket: true, spin: 0.4 }); label(c, "kapcai: lights, basket, key, plate", 200, y + 16);
    const rL = 140, rx = 375, rr = kapcaiRider(rx, y, rL, rL / 0.75, 1);
    kapcai(c, p, rx, y, rL, f, { t, tail: 0.8, spin: 1.2 });
    adik(c, p, rr.x, rr.y, rL / 0.75, f, { posture: "chair", sit: rr.sit, lean: rr.lean, reachF: rr.reachF, reachB: rr.reachB, gripF: rr.gripF, gripB: rr.gripB }, { t, helmet: "head" }); label(c, "rider (kapcaiRider)", rx + 80, y + 16);
    kapcai(c, p, 700, y, 100, f, { t, kick: true, lean: 0.25, dir: -1 }); label(c, "kick+lean dir-1", 660, y + 16);
    buluh(c, p, 935, y, 250, f, { t, seed: 1, sway: 1 }); label(c, "buluh", 930, y + 16);
    // ---- row 8: dark pass strip
    const pd = PAL.dark, fd = pd.fig; c.fillStyle = pd.wall; c.fillRect(0, 1765, 1080, 155); y = 1905; ground(c, y, "rgba(90,110,150,0.5)");
    const Ad = sizeFor("adult", "wide") * 0.2;
    mak(c, pd, 60, y, Ad, fd, {}, { t, act: "worry" }); kakak(c, pd, 140, y, Ad, fd, {}, { t, act: "phone" }); adik(c, pd, 220, y, Ad * 0.94, fd, {}, { t, helmet: "hand" });
    ustaz(c, pd, 300, y, Ad, fd, {}, { t, act: "point" }); orang(c, pd, 390, y, Ad, fd, {}, { t, seed: 5, torch: true }); polis(c, pd, 470, y, Ad, fd, {}, { t, seed: 2 });
    kapcai(c, pd, 580, y, 100, fd, { t, kick: true, headlight: 0.6, tail: 0.6 }); buluh(c, pd, 900, y, 140, fd, { t, seed: 2, sway: 1.2 });
    label(c, "DARK PASS", 1010, 1790, "#8aa0c8");
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
