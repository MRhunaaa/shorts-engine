// QA sheet for the Horror8 cast (composition H8Cast): every act, walk strip with footprints (foot lock), hand/face close-ups, phoneHands
// 4 screens, kereta, bunga, puteri at vis 0.3 / 0.7 / dissolve 0.5, and a dark-pass strip.
// Render: COMP=H8Cast node scripts/bridge-stills.mjs out/horror8/cast_ "0" 1
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { PAL, Pal } from "../horror1/paint";
import { stanley, kawan, penyelamat, penduduk, keluarga, puteriKatanya, bunga, kereta, phoneHands, sizeFor, walkDistance, footPlant, clingHolds } from "./cast";

type C = CanvasRenderingContext2D;
const label = (c: C, s: string, x: number, y: number, col = "#7a2a1a") => { c.fillStyle = col; c.font = "12px monospace"; c.textAlign = "center"; c.fillText(s, x, y); };
const ground = (c: C, y: number, col = "rgba(120,80,50,0.5)") => { c.fillStyle = col; c.fillRect(0, y, 1080, 1.5); };
/** a steep (~80°) slope face for the cling pose, rising toward +x */
const slope = (c: C, p: Pal, x: number, y: number, H: number) => {
  c.fillStyle = p.wood2; c.beginPath(); c.moveTo(x + 0.14 * H, y + 4); c.lineTo(x + 0.14 * H + 0.22 * H, y - 1.25 * H); c.lineTo(x + 0.6 * H, y - 1.25 * H); c.lineTo(x + 0.6 * H, y + 4); c.closePath(); c.fill();
};

export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!, p = PAL.lit, f = p.fig, t = 1.3; c.fillStyle = p.wall; c.fillRect(0, 0, 1080, 1920);
    const K = 0.36, A = sizeFor("adult", "wide") * K;
    const xs = (i: number) => 56 + i * 117;
    // ---- row 1: Stanley acts
    let y = 300; ground(c, y);
    stanley(c, p, xs(0), y, A, f, { walk: 1.2 }, { t, act: "hike" }); label(c, "stanley hike", xs(0), y + 16);
    stanley(c, p, xs(1), y, A, f, {}, { t, act: "phone" }); label(c, "phone", xs(1), y + 16);
    stanley(c, p, xs(2) - 20, y, A, f, {}, { t, act: "slump", weak: 0.8 }); label(c, "slump w.8", xs(2), y + 16);
    slope(c, p, xs(3) - 10, y, A); { const h = clingHolds(xs(3) - 10, y, A, 1); c.fillStyle = "rgba(200,40,30,0.8)"; for (const q of [h.far, h.near]) c.fillRect(q[0] - 2, q[1] - 2, 4, 4); }
    stanley(c, p, xs(3) - 10, y, A, f, {}, { t, act: "cling", weak: 0.8 }); label(c, "cling w.8", xs(3), y + 16);
    stanley(c, p, xs(4) + 60, y, A, f, {}, { t, act: "lie", weak: 1 }); label(c, "lie", xs(4) + 50, y + 16);
    penyelamat(c, p, xs(6) + 4, y, A, f, {}, { t, seed: 2, act: "help" });
    stanley(c, p, xs(6) - 14, y, A, f, { walk: 0.8 }, { t, act: "helped", weak: 0.9 }); label(c, "helped + help", xs(6) - 10, y + 16);
    stanley(c, p, xs(7) + 10, y, A, f, {}, { t, act: "listen", headlamp: true }); label(c, "listen lamp", xs(7) + 10, y + 16);
    stanley(c, p, xs(8), y, A, f, {}, { t, act: "hike", pack: false, weak: 0.3 }); label(c, "no pack", xs(8), y + 16);
    // ---- row 2: kawan + penyelamat
    y = 568; ground(c, y);
    kawan(c, p, xs(0), y, A, f, {}, { t, seed: 1, act: "stand" }); label(c, "kawan s1", xs(0), y + 16);
    kawan(c, p, xs(1), y, A, f, {}, { t, seed: 2, act: "phone" }); label(c, "phone s2", xs(1), y + 16);
    kawan(c, p, xs(2), y, A, f, {}, { t, seed: 3, act: "torch" }); label(c, "torch s3", xs(2), y + 16);
    kawan(c, p, xs(3), y, A, f, {}, { t, seed: 4, act: "point" }); label(c, "point s4", xs(3), y + 16);
    penyelamat(c, p, xs(4), y, A, f, {}, { t, seed: 1, act: "stand" }); label(c, "bomba stand", xs(4), y + 16);
    penyelamat(c, p, xs(5), y, A, f, {}, { t, seed: 3, act: "torch" }); label(c, "torch", xs(5), y + 16);
    penyelamat(c, p, xs(6), y, A, f, {}, { t, seed: 4, act: "radio" }); label(c, "radio", xs(6), y + 16);
    penyelamat(c, p, xs(7) - 20, y, A, f, {}, { t, seed: 5, act: "rope" }); label(c, "rope", xs(7), y + 16);
    penyelamat(c, p, xs(8), y, A, f, {}, { t, seed: 6, act: "point" }); label(c, "point", xs(8), y + 16);
    // ---- row 3: penduduk + keluarga
    y = 836; ground(c, y);
    penduduk(c, p, xs(0), y, A, f, {}, { t, seed: 1, act: "stand" }); label(c, "penduduk s1", xs(0), y + 16);
    penduduk(c, p, xs(1), y, A, f, {}, { t, seed: 2, act: "listen" }); label(c, "listen s2", xs(1), y + 16);
    penduduk(c, p, xs(2), y, A, f, {}, { t, seed: 3, act: "cupEar" }); label(c, "cupEar s3", xs(2), y + 16);
    penduduk(c, p, xs(3), y, A, f, {}, { t, seed: 4, act: "call" }); label(c, "call s4", xs(3), y + 16);
    penduduk(c, p, xs(4), y, A * 0.95, f, {}, { t, seed: 5, act: "point", old: true }); label(c, "point old", xs(4), y + 16);
    keluarga(c, p, xs(5), y, A, f, {}, { t, role: "ibu", act: "worry" }); label(c, "ibu worry", xs(5), y + 16);
    keluarga(c, p, xs(6), y, A, f, {}, { t, role: "ibu", act: "phone" }); label(c, "ibu phone", xs(6), y + 16);
    keluarga(c, p, xs(7), y, A, f, {}, { t: 1.45, role: "bapa", act: "deny" }); label(c, "bapa deny", xs(7), y + 16);
    keluarga(c, p, xs(8), y, A, f, { dir: -1 }, { t, role: "bapa", act: "stand" }); label(c, "bapa dir-1", xs(8), y + 16);
    // ---- row 4: walk strip (8 phases), footprints from footPlant (red = far, blue = near)
    const yy = 1012, Hh = sizeFor("adult", "wide") * 0.22; ground(c, yy);
    for (let k = 0; k < 8; k++) {
      const ph = (k * Math.PI) / 4, cx = 60 + k * 132, fp = footPlant(ph, Hh), wd = walkDistance(ph, Hh);
      for (const [leg, colr] of [[fp.F, "rgba(200,40,30,0.85)"], [fp.B, "rgba(40,90,200,0.85)"]] as const) if (leg.contact) { c.fillStyle = colr; c.fillRect(cx + leg.ground - wd - 0.03 * Hh, yy + 3, 0.138 * Hh, 4); }
      stanley(c, p, cx, yy, Hh, f, { walk: ph }, { t: t + k * 0.1, act: "hike" }); label(c, `hike ${k}/8`, cx + 30, yy + 16);
    }
    // ---- row 5: phoneHands, 4 screens
    const box = (bx: number, by: number, w: number, h: number, s: string, fn: () => void, bg = p.wall2) => { c.save(); c.fillStyle = bg; c.fillRect(bx, by, w, h); c.beginPath(); c.rect(bx, by, w, h); c.clip(); fn(); c.restore(); c.strokeStyle = "#7a2a1a"; c.strokeRect(bx, by, w, h); label(c, s, bx + w / 2, by + h - 6); };
    const scr = ["sent", "nosignal", "viral", "off"] as const;
    scr.forEach((sname, i) => box(8 + i * 268, 1036, 260, 330, `phone ${sname}`, () => phoneHands(c, p, 8 + i * 268 + 130, 1036 + 150, 250, { t: i === 0 ? 2.0 : 1.3, screen: sname, glow: 1, taps: [2.0], seed: i + 1 })));
    // ---- row 6: close-ups + puteri + bunga
    box(8, 1374, 260, 250, "cling close (roots, weak)", () => { const H2 = 700, x = 60, yb = 1374 + 1.1 * H2; c.fillStyle = p.wood2; c.fillRect(x + 0.27 * H2, 1374, 200, 250); stanley(c, p, x, yb, H2, f, {}, { t, act: "cling", weak: 0.9 }); });
    box(276, 1374, 260, 250, "bapa deny close", () => { const H2 = 800, x = 340, yb = 1374 + 1.02 * H2; keluarga(c, p, x, yb, H2, f, {}, { t: 1.45, role: "bapa", act: "deny" }); });
    box(544, 1374, 340, 250, "puteri vis .3 / .7 / dissolve .5", () => { const Hp = 220; for (let i = 0; i < 3; i++) puteriKatanya(c, p, 600 + i * 110, 1374 + 236, Hp, { t: 2 + i, vis: i === 0 ? 0.3 : 0.7, offer: i === 0 ? 0.2 : 1, dissolve: i === 2 ? 0.5 : 0 }); }, "#d9c3b0");
    box(892, 1374, 180, 250, "bunga", () => { bunga(c, p, 950, 1374 + 236, 200, { t, seed: 1 }); bunga(c, p, 1040, 1374 + 236, 90, { t, seed: 2, open: 0.5 }); });
    // ---- row 7: kereta
    y = 1745; ground(c, y);
    kereta(c, p, 170, y, 320, f, { t, dusty: 0.6 }); label(c, "kereta (dew, dusty .6)", 170, y + 16);
    kereta(c, p, 500, y, 280, f, { t, door: 0.8, headlight: 1 }); label(c, "door .8 + headlight", 500, y + 16);
    kawan(c, p, 790, y, 120, f, {}, { t, seed: 2, act: "stand" }); kereta(c, p, 935, y, 264, f, { t, dir: -1 }); label(c, "scale: car = 2.2x person", 900, y + 16);
    // ---- row 8: dark pass strip
    const pd = PAL.dark, fd = pd.fig; c.fillStyle = pd.wall; c.fillRect(0, 1768, 1080, 152); y = 1905; ground(c, y, "rgba(90,110,150,0.5)");
    const Ad = sizeFor("adult", "wide") * 0.19;
    stanley(c, pd, 50, y, Ad, fd, {}, { t, act: "hike", headlamp: true }); penyelamat(c, pd, 130, y, Ad, fd, {}, { t, seed: 1, act: "torch" }); penduduk(c, pd, 210, y, Ad, fd, {}, { t, seed: 3, act: "cupEar" });
    keluarga(c, pd, 290, y, Ad, fd, {}, { t, role: "ibu", act: "worry" }); kawan(c, pd, 370, y, Ad, fd, {}, { t, seed: 3, act: "torch" });
    kereta(c, pd, 520, y, 180, fd, { t, headlight: 0.6 }); bunga(c, pd, 660, y, 90, { t, seed: 3 }); puteriKatanya(c, pd, 740, y, 130, { t, vis: 0.8, offer: 1 });
    phoneHands(c, pd, 900, 1840, 120, { t, screen: "nosignal", glow: 1 });
    label(c, "DARK PASS", 1020, 1790, "#8aa0c8");
  }, []);
  return <AbsoluteFill style={{ background: "#000" }}><canvas ref={ref} width={1080} height={1920} /></AbsoluteFill>;
};
