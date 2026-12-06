# Horror 24 "7 Hari Dalam Dusun" (Tinta Suluh 21): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror24/`, composition `Horror24` (1080x1920, 30 fps, 41.91 s = 1257 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror21/` and `horror22/` (scenesA/B: offscreen caching per pass, `chain()` and half-frame cuts, the frame straddling a shot boundary drawn by the earlier shot, loop helper). Kampung orchard / jungle / search / found-weak technique: `horror22` (Limbang durian orchard), `horror18` (Baling elder in belukar), `horror16` (Bintulu).

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "7 HARI HILANG / DALAM DUSUN SENDIRI" at y 300-560 (0-1.9 s), then the stamp "APA YANG DIA BACA?" at y 430 and "JELI · KELANTAN · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawDusunHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`.

## The story (TRUE REPORTS: Berita Harian 25-26/5/2022, Sinar Harian, Harian Metro, Sinar Daily, MKN)
- Yaakub Ismail, 76, a retiree, Kampung Pasir Dusun, Jeli, Kelantan. On Thursday afternoon, 19 May 2022, he went down from his farm/orchard to look at rubber seedlings and could not find the way back.
- Bomba, police and villagers searched for a week.
- On the seventh day at about 6.45 pm, members of the public in the search found him in a hut (pondok) on a hill in an orchard, about 4 km from where he went missing. Conscious, able to speak, no injuries, weak. He was carried down the hill and taken to Hospital Jeli.
- He said he ate only tree leaves and drank puddle water.
- His son Mohd Sufian said his father kept up zikir and selawat the whole week; the reports call it his source of strength.
- **Respect: an elderly Muslim man; no dementia implication; no face detail beyond the rig (kopiah, baju Melayu or T-shirt + kain pelikat/trousers, rubber boots or slippers). Zikir/selawat is shown calmly and reverently: eyes closed, lips moving, prayer beads (tasbih) optional, soft warm light. No Arabic text, no Quran book as a prop, nothing eerie in that shot. No Quran/azan audio (the audio has none).**

## NEVER DRAW
No ghost, no figure, no "helper". This is a survival-and-faith story. Time is the device: sun arcs, day/night cycles, a tally of days, rain, his slippers' tracks.

## Cast (`./cast`: horror8 + horror11/12)
Yaakub = `penduduk(..., { old: true })` (elderly, kopiah); for seated/weak/carried see horror18 (`found`) and horror16 scenesB; villagers = `penduduk`/`kawan`; Bomba = `penyelamat` (orange) / police `penyelamat` navy; son = `kawan` (adult, 40s) or `keluarga` bapa.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-2.82 · who 2.82-8.86 · lost 8.86-10.29 · search 10.29-13.89 · found 13.89-19.97 · far 19.97-25.07 · food 25.07-28.5 · dhikr 28.5-33.82 · strength 33.82-36.72 · question 36.72-40.31 · end 40.31-41.91.
Cues: hilang dusun | yaakub khamis getah | jalan | bomba demi | ketujuh enam jumpa2 pondok bukit | empat2 kecederaan lemah | daun lopak | anaknya berzikir berselawat | kekuatannya | kalau baca komen smash.
walkPhase: who (Yaakub walking down from the farm), search (search line). breathPhase: lost. heartPulse: question. Dissolves at the starts of who, search, found, dhikr, question.

## Shot plan
- **hook**: frame 0 = dusk inside a hilly Kelantan dusun (durian, rambutan, rubber trees on a slope, a small zinc-roof pondok on a hill in the background, mist in the valleys); in the foreground a pair of rubber slippers/boot prints in the red mud leading away, a tally of seven scratches on a tree trunk; movement: leaves falling, mist, fireflies starting, a slow day-to-dusk light change. At [dusun] slow push-in toward the pondok on the hill.
- **who**: afternoon: Yaakub (elderly, side view) walking down a slope path from his farm (walkPhase) past durian trees; at [khamis] a calendar-style insert "KHAMIS" or the sun at 4 pm; at [getah] rows of young rubber seedlings in polybags in a nursery bed at the bottom of the slope.
- **lost**: (short, 1.4 s) the paths split into many identical paths among rubber rows, Yaakub stops, looks around (breathPhase); at [jalan] the camera rises: the dusun is a maze of hills.
- **search**: Bomba, police and villagers in a line through the dusun (walkPhase), calling, a radio; at [demi] a time-lapse: sun and moon arcs over the canopy, days ticking (1→6 on a tally).
- **found**: late-day golden light, day 7: villagers climbing a hill; at [pondok] the small orchard hut on the hilltop; at [jumpa2] they find him sitting inside the pondok, weak but awake; a villager kneels and offers water; at [bukit] they start to carry him down (a simple stretcher of sarong and poles, or two men supporting).
- **far**: a top-down map: the dusun, the place he went missing, the pondok ~4 km away (labels "HILANG" / "DITEMUI", a dashed line); at [kecederaan] cut to an ambulance at the kampung road, Hospital Jeli sign generic ("HOSPITAL"); at [lemah] he sits up on the stretcher, safe.
- **food**: close: a hand picking young leaves (pucuk) from a bush, then a rain puddle reflecting the sky; at [lopak] a cupped hand scoops water (gentle, not gross).
- **dhikr**: soft warm light, reverent: Yaakub sitting cross-legged in the pondok at night/dawn, eyes closed, lips moving, a tasbih moving bead by bead, rain stopping outside; at [berselawat] the first dawn light reaches him. Calm, no shadows creeping, nothing eerie.
- **strength**: dawn over the dusun hills, mist lifting, birds; the pondok small on the hill.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Dusun: durian, rambutan, manggis, rubber trees with tapping cuts and cups, banana clumps, lalang, ferns, red laterite paths, roots, fallen durian husks, leaf litter, ants, butterflies, hornbill far, cicadas, monkeys far, streams, puddles. Kampung: wooden Kelantan house on stilts, zinc roof, motorbike, chickens, a rubber smoke-house. Pondok: bamboo/plank hut on stilts, zinc roof, a mat, a hanging lamp unlit, a water jar. Search: torches, radios, parang, orange Bomba uniforms, police navy.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror24`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror24 node scripts/bridge-stills.mjs out/horror24/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds; another agent shares the CPU); sheet `python3 -I scripts/sheet.py out/horror24/<you>_ out/horror24/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
