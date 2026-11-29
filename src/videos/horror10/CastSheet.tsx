// QA sheet for jaslinda() (composition H10Cast): every act, weak 0 / 0.5 / 0.9, hike + stagger walk strips with footprints (foot lock)
// and a ghosted foot/pole lock test, close-ups of the hands (write, drink cupped, drink pitcher), the plastic bag of plants + mushrooms,
// the pitcher cup, face close-ups (cry, listen, headlamp) and a dark-pass strip.
// Render: COMP=H10Cast node scripts/bridge-stills.mjs out/horror10/cast_ "0" 1
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal } from "../horror1/paint";
import type { SidePose, Joints } from "../shared/rig4";
import { jaslinda, JaslindaOpt, plasticBag, periukKera, sizeFor, walkDistance, footPlant, handAnchor, headlampOf } from "./cast";

type C = CanvasRenderingContext2D;
type P2 = [number, number];
const label = (c: C, s: string, x: number, y: number, col = "#7a2a1a") => { c.fillStyle = col; c.font = "12px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const ground = (c: C, y: number, col = "rgba(120,80,50,0.5)") => { c.fillStyle = col; c.fillRect(0, y, 1080, 1.5); };

export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const A = sizeFor("adult", "wide") * 0.36;
    const xs = (i: number) => 56 + i * 117;
    const J = (pp: Pal, x: number, y: number, H: number, pose: SidePose, o: JaslindaOpt) => jaslinda(c, pp, x, y, H, pp.fig, pose, o);
    /** probe joints without drawing (empty clip) */
    const probe = (H: number, pose: SidePose, o: JaslindaOpt): Joints => { c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); const j = J(p, 0, 0, H, pose, o); c.restore(); return j; };
    const box = (bx: number, by: number, w: number, h: number, s: string, fn: () => void, bg = p.wall2) => { c.save(); c.fillStyle = bg; c.fillRect(bx, by, w, h); c.beginPath(); c.rect(bx, by, w, h); c.clip(); fn(); c.restore(); c.strokeStyle = "#7a2a1a"; c.strokeRect(bx, by, w, h); label(c, s, bx + w / 2, by + h - 6); };
    /** draw her at height H so that the probed point lands at (cx, cy) */
    const focus = (H: number, pose: SidePose, o: JaslindaOpt, at: (j: Joints) => P2, cx: number, cy: number, groundLine = false) => {
      const q = at(probe(H, pose, o)), x = cx - q[0], y = cy - q[1];
      if (groundLine) { c.fillStyle = p.wood2; c.fillRect(x - 2000, y, 4000, 400); }
      return J(p, x, y, H, pose, o);
    };
    // ---- row 1: every act
    let y = 300; ground(c, y);
    J(p, xs(0), y, A, { walk: 1.2 }, { t, act: "hike" }); label(c, "hike walk", xs(0), y + 16);
    J(p, xs(1), y, A, {}, { t, act: "hike", headlamp: true }); label(c, "hike lamp", xs(1), y + 16);
    J(p, xs(2) - 10, y, A, {}, { t, act: "write" }); label(c, "write", xs(2), y + 16);
    J(p, xs(3) - 10, y, A, {}, { t: 0.2, act: "drink" }); label(c, "drink scoop", xs(3), y + 16);
    J(p, xs(4) - 10, y, A, {}, { t: 2.0, act: "drink" }); label(c, "drink mouth", xs(4), y + 16);
    J(p, xs(5) - 10, y, A, {}, { t, act: "drink", seed: 101, weak: 0.6 }); label(c, "drink pitcher", xs(5), y + 16);
    J(p, xs(6), y, A, { walk: 0.8 }, { t, act: "stagger", weak: 0.9 }); label(c, "stagger w.9", xs(6), y + 16);
    J(p, xs(7) - 20, y, A, {}, { t, act: "sit", weak: 0.6 }); label(c, "sit w.6", xs(7), y + 16);
    J(p, xs(8) - 20, y, A, {}, { t, act: "listen", weak: 0.6 }); label(c, "listen w.6", xs(8), y + 16);
    // ---- row 2: weak 0 / .5 / .9 + cry + variants
    y = 560; ground(c, y);
    [0, 0.5, 0.9].forEach((w, i) => { J(p, xs(i), y, A, {}, { t, act: "hike", weak: w }); label(c, `hike w${w}`, xs(i), y + 16); });
    [0, 0.5, 0.9].forEach((w, i) => { J(p, xs(3 + i), y, A, {}, { t: 1.1 + i * 0.4, act: "cry", weak: w }); label(c, `cry w${w}`, xs(3 + i), y + 16); });
    J(p, xs(6), y, A, { dir: -1, walk: 2.4 }, { t, act: "hike", headlamp: true }); label(c, "hike dir-1", xs(6), y + 16);
    J(p, xs(7), y, A, {}, { t, act: "stagger", weak: 0.5, pack: false }); label(c, "stagger nopack", xs(7), y + 16);
    J(p, xs(8), y, A, { posture: "stand" }, { t, act: "listen" }); label(c, "listen stand", xs(8), y + 16);
    // ---- row 3: hike walk strip (8 phases), footprints (red = far, blue = near) + pole tip (green)
    const Hh = sizeFor("adult", "wide") * 0.22;
    const strip = (yy: number, act: "hike" | "stagger", gait: "walk" | "stagger") => {
      ground(c, yy);
      for (let k = 0; k < 8; k++) {
        const ph = (k * Math.PI) / 4, cx = 60 + k * 132, fp = footPlant(ph, Hh, { gait }), wd = walkDistance(ph, Hh, { gait });
        for (const [leg, colr] of [[fp.F, "rgba(200,40,30,0.85)"], [fp.B, "rgba(40,90,200,0.85)"]] as const) if (leg.contact) { c.fillStyle = colr; c.fillRect(cx + leg.ground - wd - 0.03 * Hh, yy + 3, 0.138 * Hh, 4); }
        J(p, cx, yy, Hh, { walk: ph }, { t: t + k * 0.1, act, weak: act === "stagger" ? 0.9 : 0 }); label(c, `${act} ${k}/8`, cx + 30, yy + 16);
      }
    };
    strip(790, "hike", "walk");
    strip(985, "stagger", "stagger");
    // ---- row 4: lock test, 6 ghosted phases walking across (feet and pole tip must stay put while planted)
    box(8, 1004, 1064, 150, "lock test: hike phases 0..1.25pi ghosted, walking across (feet + pole tip planted)", () => {
      const yy = 1130, H3 = 120; ground(c, yy);
      for (let k = 0; k < 6; k++) { const ph = (k * Math.PI) / 4; c.globalAlpha = 0.35; J(p, 120 + walkDistance(ph, H3), yy, H3, { walk: ph }, { t, act: "hike", pack: false }); }
      c.globalAlpha = 1;
      for (let k = 0; k < 8; k++) { const ph = (k * Math.PI) / 4; c.globalAlpha = 0.3; J(p, 520 + walkDistance(ph, H3, { gait: "stagger" }), yy, H3, { walk: ph }, { t, act: "stagger", weak: 0.9, pack: false }); }
      c.globalAlpha = 1;
    });
    // ---- row 5: hand close-ups + bag + pitcher
    const bw = 260, by = 1162, bh = 300;
    box(8, by, bw, bh, "write: stick in the soil", () => { const j = focus(1100, {}, { t, act: "write" }, (jj) => { const a = handAnchor(jj, "B"); return [a.x + 40, a.y + 60]; }, 8 + bw / 2, by + bh / 2, true); void j; });
    box(276, by, bw, bh, "drink: cupped hands at mouth", () => { focus(1000, {}, { t: 2.0, act: "drink" }, (jj) => [jj.chin[0], jj.chin[1] + 40], 276 + bw / 2 - 10, by + bh / 2); });
    box(544, by, bw, bh, "drink: pitcher cup", () => { focus(1000, {}, { t, act: "drink", seed: 101, weak: 0.6 }, (jj) => [jj.chin[0], jj.chin[1] + 30], 544 + bw / 2 - 20, by + bh / 2); });
    box(812, by, bw, bh, "plastic bag: plants + mushrooms", () => { plasticBag(c, p, 812 + bw / 2, by + 20, 250, f, { t, sway: 0.05 }); });
    // ---- row 6: stagger hand + bag at body scale, faces, pitcher alone
    const by2 = 1470, bh2 = 290;
    box(8, by2, bw, bh2, "stagger: bag in the fist", () => { focus(900, { walk: 0.8 }, { t, act: "stagger", weak: 0.9 }, (jj) => { const a = handAnchor(jj, "B"); return [a.x, a.y + 60]; }, 8 + bw / 2, by2 + bh2 / 2); });
    box(276, by2, bw, bh2, "cry: hands at face w.9", () => { focus(1100, {}, { t: 1.4, act: "cry", weak: 0.9 }, (jj) => [jj.chin[0], jj.chin[1] - 20], 276 + bw / 2, by2 + bh2 / 2); });
    box(544, by2, bw, bh2, "listen: head up, frozen + lamp", () => { focus(1100, {}, { t, act: "listen", weak: 0.5, headlamp: true }, (jj) => [jj.chin[0], jj.chin[1] - 20], 544 + bw / 2, by2 + bh2 / 2); });
    box(812, by2, bw, bh2, "periukKera (close-up export)", () => { periukKera(c, p, 812 + bw / 2, by2 + 150, 170, 0.35, f, { t, water: 0.9, pour: 90 }); periukKera(c, p, 812 + 50, by2 + 230, 70, -0.1, f, { t, seed: 3 }); });
    // ---- row 7: dark pass strip
    const pd = PAL.dark; c.fillStyle = pd.wall; c.fillRect(0, 1768, 1080, 152); y = 1905; ground(c, y, "rgba(90,110,150,0.5)");
    const Ad = sizeFor("adult", "wide") * 0.19;
    const jl = J(pd, 60, y, Ad, { walk: 1.0 }, { t, act: "hike", headlamp: true }); const hl = headlampOf(jl); c.fillStyle = "rgba(255,240,200,0.9)"; c.beginPath(); c.arc(hl.x, hl.y, 2, 0, 7); c.fill();
    J(pd, 160, y, Ad, {}, { t, act: "write" }); J(pd, 250, y, Ad, {}, { t: 2, act: "drink" }); J(pd, 340, y, Ad, { walk: 1.5 }, { t, act: "stagger", weak: 0.9 });
    J(pd, 430, y, Ad, {}, { t, act: "sit", weak: 0.8 }); J(pd, 520, y, Ad, {}, { t, act: "listen", weak: 0.8 }); J(pd, 610, y, Ad, {}, { t, act: "cry", weak: 0.9 });
    J(pd, 700, y, Ad, {}, { t, act: "drink", seed: 101 }); plasticBag(c, pd, 800, 1800, 90, pd.fig, { t }); periukKera(c, pd, 880, 1860, 60, 0.2, pd.fig, { t, water: 0.8 });
    label(c, "DARK PASS", 1010, 1790, "#8aa0c8");
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
