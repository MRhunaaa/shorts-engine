// Tinta Suluh typography v2 (replaces the prototype Courier New / Impact): loaded via @remotion/google-fonts (waits for the font before render).
import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as plex } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as anton } from "@remotion/google-fonts/Anton";
/** TITLE = episode titles + end-card brand (Fraunces 900, slight tracking); CAPTION = narration subtitles (Plus Jakarta Sans 800);
 *  LABEL = documentary lower-thirds, dates, places, sources (IBM Plex Mono 600, uppercase, tracked); STAMP = beat stamps (Anton). */
export const FONTS = { TITLE: fraunces().fontFamily, CAPTION: jakarta().fontFamily, LABEL: plex().fontFamily, STAMP: anton().fontFamily };
export const COLORS = { paper: "#f4ecda", red: "#c4121a", keyRed: "#e0261f", dim: "#b8ab90", ink: "#0b0d12" };
