// Typography audition sheet (composition TypeSheet): candidate title / caption / label fonts on a Tinta Senter background.
import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as anton } from "@remotion/google-fonts/Anton";
import { loadFont as bebas } from "@remotion/google-fonts/BebasNeue";
import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as oswald } from "@remotion/google-fonts/Oswald";
import { loadFont as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as intert } from "@remotion/google-fonts/InterTight";
import { loadFont as barlow } from "@remotion/google-fonts/BarlowCondensed";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as cprime } from "@remotion/google-fonts/CourierPrime";
const F = { anton: anton().fontFamily, bebas: bebas().fontFamily, fraunces: fraunces().fontFamily, oswald: oswald().fontFamily, jakarta: jakarta().fontFamily, intert: intert().fontFamily, barlow: barlow().fontFamily, plex: plex().fontFamily, cprime: cprime().fontFamily };
const cap = (ff: string, w: number) => ({ fontFamily: ff, fontWeight: w, fontSize: 50, color: "#f4ecda", textShadow: "0 0 16px rgba(0,0,0,.95), 0 3px 0 #000", lineHeight: 1.25 });
export const TypeSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 35%, #2a3550, #070a12)", padding: 50, gap: 18, display: "flex", flexDirection: "column" }}>
    {([["A Anton", F.anton, 400], ["B Bebas Neue", F.bebas, 400], ["C Fraunces 900", F.fraunces, 900], ["D Oswald 700", F.oswald, 700]] as const).map(([n, ff, w]) =>
      <div key={n}><span style={{ fontFamily: F.plex, color: "#999", fontSize: 22 }}>{n}</span><div style={{ fontFamily: ff, fontWeight: w, fontSize: 120, lineHeight: 1, color: "#c4121a", letterSpacing: 4 }}>BELI TELUR</div></div>)}
    {([["1 Plus Jakarta 800", F.jakarta, 800], ["2 Inter Tight 800", F.intert, 800], ["3 Barlow Cond 700", F.barlow, 700]] as const).map(([n, ff, w]) =>
      <div key={n}><span style={{ fontFamily: F.plex, color: "#999", fontSize: 22 }}>{n}</span><div style={cap(ff, w)}>Malam tu, dia keluar sekejap je... <span style={{ color: "#e0261f" }}>hilang</span> 11 hari.</div></div>)}
    {([["x IBM Plex Mono 600", F.plex, 600], ["y Courier Prime 700", F.cprime, 700], ["z Inter Tight 700", F.intert, 700]] as const).map(([n, ff, w]) =>
      <div key={n} style={{ display: "flex", gap: 16, alignItems: "center" }}><span style={{ fontFamily: F.plex, color: "#999", fontSize: 22, width: 260 }}>{n}</span>
        <span style={{ fontFamily: ff, fontWeight: w, fontSize: 40, color: "#f4ecda", letterSpacing: 4 }}>KAMPUNG KUBANG · TUMPAT</span></div>)}
  </AbsoluteFill>);
