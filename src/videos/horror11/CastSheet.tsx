// QA sheet for kanak() (composition H11Cast): every act, holdUp 0 / 0.5 / 1, wet 0 / 0.6, two girls walking hand in hand (kanakPair),
// a walk strip with footprints (foot lock), seed variants (t-shirt + skirt, small baju kurung, small tudung), close-ups of the raised
// empty hand / cold hug / play stick, the loose selipar export, and a dark-pass strip.
// Render: COMP=H11Cast node scripts/bridge-stills.mjs out/horror11/cast_ "0" 1
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { kanak, KanakOpt, kanakPair, selipar, sizeFor, walkDistance, footPlant, handAnchor } from "./cast";

type C = CanvasRenderingContext2D;
type P2 = [number, number];
const label = (c: C, s: string, x: number, y: number, col = "#7a2a1a") => { c.fillStyle = col; c.font = "12px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const ground = (c: C, y: number, col = "rgba(120,80,50,0.5)") => { c.fillStyle = col; c.fillRect(0, y, 1080, 1.5); };

export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const K = sizeFor("child", "medium") * 0.3; // ~228 px
    const xs = (i: number) => 64 + i * 118;
    const J = (pp: Pal, x: number, y: number, H: number, pose: SidePose, o: KanakOpt) => kanak(c, pp, x, y, H, pp.fig, pose, o);
    const probe = (H: number, pose: SidePose, o: KanakOpt): Joints => { c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); const j = J(p, 0, 0, H, pose, o); c.restore(); return j; };
    const box = (bx: number, by: number, w: number, h: number, s: string, fn: () => void, bg = p.wall2) => { c.save(); c.fillStyle = bg; c.fillRect(bx, by, w, h); c.beginPath(); c.rect(bx, by, w, h); c.clip(); fn(); c.restore(); c.strokeStyle = "#7a2a1a"; c.strokeRect(bx, by, w, h); label(c, s, bx + w / 2, by + h - 6); };
    const focus = (H: number, pose: SidePose, o: KanakOpt, at: (j: Joints) => P2, cx: number, cy: number, seat = 0) => {
      const q = at(probe(H, pose, o)), x = cx - q[0], y = cy - q[1];
      c.fillStyle = p.wood2; if (seat) { c.beginPath(); c.ellipse(x - 0.02 * H, y + seat * 0.5, 0.16 * H, seat * 0.6, 0, 0, 7); c.fill(); c.fillRect(x - 2000, y + seat, 4000, 400); } else c.fillRect(x - 2000, y, 4000, 400);
      return J(p, x, y, H, pose, o);
    };
    const rock = (x: number, y: number, w: number, h: number, pp = p) => { c.fillStyle = pp.wood; c.beginPath(); c.moveTo(x - w / 2, y + h); c.quadraticCurveTo(x - w / 2, y, x, y - 3); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y + h); c.closePath(); c.fill(); };
    // ---- row 1: every act x variant (seed 3 = tee+skirt, 4 = kurung, 5 = tudung)
    let y = 300; ground(c, y);
    J(p, xs(0), y, K, { walk: 1.2 }, { t, act: "walk", seed: 3 }); label(c, "walk tee", xs(0), y + 16);
    J(p, xs(1), y, K, { walk: 2.6 }, { t, act: "walk", seed: 4 }); label(c, "walk kurung", xs(1), y + 16);
    J(p, xs(2), y, K, { walk: 4.0 }, { t, act: "walk", seed: 5 }); label(c, "walk tudung", xs(2), y + 16);
    J(p, xs(3), y, K, {}, { t, act: "stand", seed: 3 }); label(c, "stand tee", xs(3), y + 16);
    J(p, xs(4), y, K, {}, { t, act: "stand", seed: 4 }); label(c, "stand kurung", xs(4), y + 16);
    J(p, xs(5), y, K, {}, { t, act: "stand", seed: 5 }); label(c, "stand tudung", xs(5), y + 16);
    J(p, xs(6) - 20, y, K, {}, { t, act: "play", seed: 3 }); label(c, "play tee", xs(6), y + 16);
    J(p, xs(7) - 20, y, K, {}, { t: 2.1, act: "play", seed: 5 }); label(c, "play tudung", xs(7), y + 16);
    J(p, xs(8) - 10, y, K, { dir: -1 }, { t, act: "stand", seed: 4 }); label(c, "dir -1", xs(8), y + 16);
    // ---- row 2: sit / cold on rocks, wet 0 / .6
    y = 560; ground(c, y);
    const seatH = 0.2 * K;
    [[3, "sit", 0], [4, "sit", 0.6], [5, "sit", 0], [3, "cold", 0], [4, "cold", 0.6], [5, "cold", 0.6]].forEach(([s, a, w], i) => {
      const cx = 70 + i * 150; rock(cx + 0.02 * K, y - seatH, 0.42 * K, seatH);
      J(p, cx - 0.04 * K, y - seatH, K, {}, { t: t + i * 0.13, act: a as "sit" | "cold", wet: w as number, seed: s as number }); label(c, `${a} s${s} w${w}`, cx, y + 16);
    });
    J(p, 980, y, K, {}, { t, act: "stand", seed: 3, wet: 0.6 }); label(c, "stand wet.6", 980, y + 16);
    // ---- row 3: holdUp 0 / .5 / 1 (walk + stand) and the pair holding hands
    y = 830; ground(c, y);
    [0, 0.5, 1].forEach((h, i) => { J(p, xs(i), y, K, { walk: 1.0 + i }, { t, act: "walk", holdUp: h, seed: 3 + i }); label(c, `walk hold${h}`, xs(i), y + 16); });
    [0.5, 1].forEach((h, i) => { J(p, xs(3 + i), y, K, {}, { t, act: "stand", holdUp: h, seed: 4 }); label(c, `stand hold${h}`, xs(3 + i), y + 16); });
    kanakPair(c, p, 690, y, K, p.fig, { walk: 1.4 }, { t, seeds: [3, 4] }); label(c, "pair", 720, y + 16);
    kanakPair(c, p, 880, y, K, p.fig, { walk: 3.1 }, { t, seeds: [4, 5], holdUp: 1, wet: 0.6 }); label(c, "pair holdUp1 wet.6", 910, y + 16);
    // ---- row 4: walk strip, 8 phases with footprints (red = far, blue = near), pair strip below
    const Hh = sizeFor("child", "medium") * 0.2;
    const strip = (yy: number, pair: boolean) => {
      ground(c, yy);
      for (let k = 0; k < 8; k++) {
        const ph = (k * Math.PI) / 4, cx = 60 + k * 128, fp = footPlant(ph, Hh, { age: "child", stride: 0.9 }), wd = walkDistance(ph, Hh, { age: "child", stride: 0.9 });
        for (const [leg, colr] of [[fp.F, "rgba(200,40,30,0.85)"], [fp.B, "rgba(40,90,200,0.85)"]] as const) if (leg.contact) { c.fillStyle = colr; c.fillRect(cx + leg.ground - wd - 0.03 * Hh, yy + 3, 0.12 * Hh, 4); }
        if (pair) kanakPair(c, p, cx, yy, Hh, p.fig, { walk: ph }, { t: t + k * 0.1, holdUp: 1, seeds: [3, 5] });
        else J(p, cx, yy, Hh, { walk: ph }, { t: t + k * 0.1, act: "walk", seed: 3 + (k % 3) });
        label(c, `${k}/8`, cx + 20, yy + 16);
      }
    };
    strip(1040, false);
    // lock test: ghosted phases walking across, two pairs of small footprints only
    box(8, 1060, 1064, 150, "lock test: walk phases ghosted walking across (feet planted) + the kakak footprints: two pairs only", () => {
      const yy = 1180, H3 = 120; ground(c, yy);
      for (let k = 0; k < 8; k++) { const ph = (k * Math.PI) / 4; c.globalAlpha = 0.3; J(p, 80 + walkDistance(ph, H3, { age: "child", stride: 0.9 }), yy, H3, { walk: ph }, { t, act: "walk", seed: 3 }); }
      c.globalAlpha = 1;
      for (let k = 0; k < 6; k++) { const ph = (k * Math.PI) / 3; c.globalAlpha = 0.3; kanakPair(c, p, 560 + walkDistance(ph, H3, { age: "child", stride: 0.9 }), yy, H3, p.fig, { walk: ph }, { t, holdUp: 1, seeds: [3, 4] }); }
      c.globalAlpha = 1;
    });
    // ---- row 5: close-ups (medium scale; still at a distance, faces small)
    const bw = 260, by = 1218, bh = 300;
    box(8, by, bw, bh, "holdUp 1: fist around nothing", () => { focus(700, { walk: 1.2 }, { t, act: "walk", holdUp: 1, seed: 3 }, (jj) => { const a = handAnchor(jj, "B"); return [a.x - 20, a.y + 40]; }, 8 + bw / 2, by + bh / 2); });
    box(276, by, bw, bh, "cold: hug + shiver, wet .6", () => { focus(520, {}, { t, act: "cold", wet: 0.6, seed: 4 }, (jj) => [jj.hip[0] + 60, jj.hip[1] - 70], 276 + bw / 2, by + bh / 2, 40); });
    box(544, by, bw, bh, "play: stick in the puddle", () => { focus(560, {}, { t, act: "play", seed: 5 }, (jj) => { const a = handAnchor(jj, "B"); return [a.x, a.y + 40]; }, 544 + bw / 2, by + bh / 2); });
    box(812, by, bw, bh, "selipar export (pink + yellow pair)", () => {
      c.fillStyle = p.wood; c.fillRect(812, by + 190, bw, 120);
      selipar(c, p, 812 + 80, by + 190, 110, "#c97a8c", { t, ang: -0.05, swing: Math.sin(t * 2) });
      selipar(c, p, 812 + 170, by + 196, 110, "#c9a640", { t, ang: 0.08, swing: 0.3, wet: 0.7, seed: 2 });
      selipar(c, p, 812 + 110, by + 110, 90, p.fig, { t, ang: 0.0, swing: -0.5 });
    });
    // ---- row 6: pair at medium (the kakak shot) + variants at scale
    const by2 = 1526, bh2 = 236;
    box(8, by2, 528, bh2, "pair walking hand in hand, near girl holdUp 1 (nobody there)", () => { const yy = by2 + 210; c.fillStyle = p.wood2; c.fillRect(8, yy, 528, 40); kanakPair(c, p, 280, yy, 190, p.fig, { walk: 2.2 }, { t, holdUp: 1, seeds: [3, 5] }); });
    box(544, by2, 528, bh2, "variants: tee+skirt / baju kurung / tudung (stand, wet .6)", () => { const yy = by2 + 210; c.fillStyle = p.wood2; c.fillRect(544, yy, 528, 40); [3, 4, 5].forEach((s, i) => { J(p, 600 + i * 90, yy, 190, {}, { t, act: "stand", seed: s }); J(p, 880 + i * 70, yy, 150, {}, { t, act: "stand", seed: s, wet: 0.6 }); }); });
    // ---- row 7: dark pass strip
    const pd = PAL.dark; c.fillStyle = pd.wall; c.fillRect(0, 1768, 1080, 152); y = 1905; ground(c, y, "rgba(90,110,150,0.5)");
    const Kd = sizeFor("child", "medium") * 0.16;
    J(pd, 60, y, Kd, { walk: 1.0 }, { t, act: "walk", seed: 3 }); J(pd, 140, y, Kd, {}, { t, act: "stand", seed: 4 }); J(pd, 220, y, Kd, {}, { t, act: "play", seed: 5 });
    rock(330, y - 0.2 * Kd, 0.45 * Kd, 0.2 * Kd, pd); J(pd, 320, y - 0.2 * Kd, Kd, {}, { t, act: "cold", seed: 3, wet: 0.6 });
    rock(430, y - 0.2 * Kd, 0.45 * Kd, 0.2 * Kd, pd); J(pd, 420, y - 0.2 * Kd, Kd, {}, { t, act: "sit", seed: 5 });
    kanakPair(c, pd, 540, y, Kd, pd.fig, { walk: 1.8 }, { t, holdUp: 1, seeds: [3, 4], wet: 0.6 });
    J(pd, 700, y, Kd, { walk: 2.2 }, { t, act: "walk", holdUp: 1, seed: 4 });
    selipar(c, pd, 820, y - 2, 40, pd.fig, { t, swing: 0.4 }); selipar(c, pd, 870, y - 2, 40, pd.fig, { t, swing: -0.2 });
    label(c, "DARK PASS", 1010, 1790, "#8aa0c8");
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
