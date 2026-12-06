// Tinta Suluh typography v2 (replaces the prototype Courier New / Impact): loaded via @remotion/google-fonts (waits for the font before render).
import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as anton } from "@remotion/google-fonts/Anton";
import { loadFont as notoKR } from "@remotion/google-fonts/NotoSansKR";
import { loadFont as notoJP } from "@remotion/google-fonts/NotoSansJP";
import { loadFont as notoSC } from "@remotion/google-fonts/NotoSansSC";
import { loadFont as notoTH } from "@remotion/google-fonts/NotoSansThai";
import { loadFont as notoAR } from "@remotion/google-fonts/NotoSansArabic";
import { loadFont as notoHI } from "@remotion/google-fonts/NotoSansDevanagari";
import { SCRIPT } from "./lang";
/** TITLE = episode titles + end-card brand (Fraunces 900, slight tracking); CAPTION = narration subtitles (Plus Jakarta Sans 800);
 *  LABEL = documentary lower-thirds, dates, places, sources (IBM Plex Mono 600, uppercase, tracked); STAMP = beat stamps (Anton). */
const W = { weights: ["400", "700", "800", "900"] } as never;
const FALLBACK: string = SCRIPT === "kr" ? notoKR("normal", W).fontFamily : SCRIPT === "jp" ? notoJP("normal", W).fontFamily : SCRIPT === "sc" ? notoSC("normal", W).fontFamily
  : SCRIPT === "th" ? notoTH().fontFamily : SCRIPT === "ar" ? notoAR().fontFamily : SCRIPT === "hi" ? notoHI().fontFamily : "";
const fam = (f: string) => (FALLBACK ? `${f}, ${FALLBACK}` : f);
/** Non-Latin scripts: set SCRIPT in ./lang.ts; every family then falls back to the matching Noto font. */
export const FONTS = { TITLE: fam(fraunces().fontFamily), CAPTION: fam(jakarta().fontFamily), LABEL: fam(plex().fontFamily), STAMP: fam(anton().fontFamily) };
export const COLORS = { paper: "#f4ecda", red: "#c4121a", keyRed: "#e0261f", dim: "#b8ab90", ink: "#0b0d12" };
