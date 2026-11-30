# Horror 14 "Puteri Bukit Broga" (Tinta Suluh 11, series "SIAPA YANG BAWA?" EP 4): brief for every agent (QUALITY v2 + analytics rules)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror14/`. Composition `Horror14` (1080x1920, 30 fps, 48.94 s = 1468 frames). Narration: Brian (Malay). General engine rules: `src/videos/horror8/BRIEF.md`. **Closest previous episode (mountain, hiker, SAR): `src/videos/horror8/` (scenesA/B: hiker, SAR, jungle slope, summit). Reuse its drawing ideas and helpers (copy code into your own file).** Latest technique (loop helper, typography, cast use): `src/videos/horror12/scenesA.ts` / `scenesB.ts`.

## Analytics rules (30 Nov: these decide views)
- Frame 0 = strong, MOVING image, subject in y 760-1100 (the engine draws hook text "7 HARI HILANG / DIJAGA SIAPA?" at y 300-560 and "BUKIT BROGA · SELANGOR · KISAH BENAR" at y 660).
- A new visual idea every 2-3 s (internal camera moves / cut-ins inside a shot), a small reveal every 10-15 s.
- LOOP: the `question` shot ends on the SAME composition as hook frame 0. Export the hook-frame helper from scenesA (`drawBrogaRidge(c, p, L, t, u)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`), like horror12's `drawCurryTable`.
- No place/date card shot exists any more; the engine puts the date/place in labels (y 300-430, left).

## The story (TRUE; never invent facts on screen)
Mainstream 2017 (Malay Mail, FMT, NST, mStar, The Star): Mohd Azarul Mukhriz, 20, hiked Bukit Broga (Semenyih, Selangor) with a group on Sun 22 Jan 2017. He split from the group and did not come down; the group noticed at about 4 pm and reported him missing at about 6 pm. The police search-and-rescue team with MOSAR (mountain SAR) volunteers searched. On Sat 28 Jan (day 7), late morning, he was found at "Puncak 3" (peak 3) of Bukit Broga, stable but very weak. He was taken to Hospital Kajang, and his father said he was warded for dehydration. To his family he only said he was "dijaga" (looked after or guarded) by someone, and would not say who.
His own account (UtusanTV interview, Oct 2024, 7 years later): he followed a small veiled girl ("budak perempuan berpurdah"), felt as if hypnotised, and she led him to a large sandy cave where there was a family in white robes. **This is testimony only; the narration says "katanya".**
Bukit Broga look: open grassy (lalang) ridges with granite boulders and outcrops, three peaks in a row, a well-worn red-earth trail with roots and steps, an oil palm estate at the base, sunrise hikers, fog in the valleys, Semenyih town lights far below at night.

## NEVER DRAW (hard rule)
No girl, no veiled figure, no family, no ghost, no shadow of a person who isn't a real searcher or Azarul. The eerie device is ABSENCE: small footprints in the red earth that Azarul's feet follow; an empty sandy cave with a warm glow inside; white cloth (a few hanging pale robes or cloth strips on a line, empty, moving slightly in a draught: clearly cloth, no heads, no arms); grass bending as if something just passed.

## Cast (`./cast`: everything from horror8 + horror11/12)
- Azarul = `stanley(c, p, x, y, H, fill, pose0, { t, act: "hike"|"phone"|"slump"|"cling"|"lie"|"helped"|"listen", weak?, pack?, headlamp? })` (young male hiker; use weak 0-1 for the found shot).
- SAR/MOSAR = `penyelamat(..., { t, seed, act: "stand"|"torch"|"radio"|"rope"|"point"|"help" })`. Police = `polis` is NOT available here; use penyelamat with radio.
- Friends in the hiking group = `kawan(..., { t, seed, act: "stand"|"phone"|"torch"|"point" })`.
- Father = `keluarga(..., { t, role: "bapa", act: "stand"|"worry"|"deny"|"phone" })`.
- `sizeFor("adult", ...)`, `headlampOf`, `torchCone`, `walkDistance`, `footPlant` as in horror8.
- Do NOT use `puteriKatanya` (it draws a figure: forbidden here).

## Timeline (ALWAYS CUE()/SHOT_RANGE(), never type times)
hook 0-5.24 · split 5.24-10.63 · report 10.63-14.88 · hill 14.88-20.34 · found 20.34-23.76 · ward 23.76-27.24 · guarded 27.24-32.85 · interview 32.85-39.14 · cave 39.14-44.19 · question 44.19-47.34 · end 47.34-48.94.
Cues: hilang broga jaga | azarul mendaki terpisah turun | laporan pasukan | bukit2 pagi enam | ketujuh puncak lemah hidup | ayahnya air | keluarga dijaga siapa1 | temu budak berpurdah | gua gua2 keluarga2 putih | siapa komen smash.
walkPhase: split (Azarul + group hiking), report (SAR line climbing, from 1.4 s in), interview (Azarul following small footprints, slow, dreamlike). breathPhase: cave. heartPulse: question. Dissolves at the start of report, found, ward, interview, question.

## Shot plan
A (`scenesA.ts`, SHOTS_A):
- **hook**: night on Broga's grassy summit ridge: frame 0 = a head-high granite boulder on the lalang ridge, mist rolling through the grass, the distant glow of Semenyih town far below, stars; a hiker's headlamp lying ALONE in the grass, still ON, its beam lighting a cone of grass blades that sway (movement). Slow push-in. At [jaga] the grass beside the lamp bends as if something passed (nobody there).
- **split**: bright morning: a group of hikers (kawan ×3 + Azarul with pack) climbing the red-earth trail through lalang, the ridge ahead; Azarul lags, stops to tie a shoe / take a photo; at [terpisah] the group goes over the crest and he is alone; at [turun] wide shot: the trail down, empty.
- **report**: dusk→night at the trailhead (oil palms, a signboard "BUKIT BROGA", parked cars): a radio crackle, SAR/MOSAR members with headlamps start up the trail in a line (walkPhase), beams crossing in the fog.
- **hill**: dawn time-lapse feel: dozens of sunrise hikers on the ridge (silhouettes against an orange sky, phones up); at [pagi] the sun rises; at [enam] the crowd fades away and the ridge is empty, a tally of 6 day-marks scratched on a rock or 6 sunrise frames, the hill too ordinary to lose someone in.
B (`scenesB.ts`, SHOTS_B):
- **found**: late morning, a sign "PUNCAK 3" on a rock; SAR members kneel beside Azarul (slump, weak 0.8) in the grass, one radios; at [hidup] his hand moves / he lifts his head.
- **ward**: Hospital Kajang: a quiet ward, a drip bag (the water theme), the father (keluarga bapa, worry) by the bed with Azarul lying (lie, weak 0.6); at [air] the drip drops.
- **guarded**: Azarul sitting on the hospital bed, family around (ibu + bapa), he looks away out of the window toward the hills; at [dijaga] a slow push-in on his face (side view, eyes down); at [siapa1] the window shows Broga's ridge in mist.
- **interview**: his account (red/amber "katanya" tint, film grain, soft vignette): the red-earth trail at dusk, SMALL bare footprints going ahead into the lalang, Azarul following them slowly (walkPhase, dazed); his feet land in the small prints; never show who made them. At [berpurdah] the footprints end at the grass.
- **cave**: still in the "katanya" tint: the mouth of a large sandy cave among granite boulders, warm light from inside, sand floor with the small footprints leading in; at [keluarga2] reveal inside: EMPTY, a few pale white robes / cloth hanging on a line, moving slightly (draught); at [putih] the cloth glows white; Azarul stands at the entrance, uneasy (breathPhase).
- **question**: back to the hook composition (import from scenesA): the lone headlamp in the grass on the ridge, mist; ends EXACTLY on hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Broga ridge: lalang and grass tufts that sway, granite boulders with lichen and cracks, red-earth trail with roots and rope handrails, fallen leaves, crickets, fireflies in the valley, moths in the headlamp beam, stars, fog banks, Semenyih lights, oil palms at the base, a "BUKIT BROGA" signboard, rubbish bins, stone steps. Hospital: drip stand, bed rails, curtain track, clipboard, window blinds, a wall clock, plastic chair. Cave: sand ripples, roots hanging from the rock, drips, bats, warm glow, dust.

## Rules for parallel work
- Edit ONLY your own file (scenesA.ts or scenesB.ts). Do not touch types.ts, kit.ts, cast.ts, Horror14.tsx, timeline.json, words.ts, scenes.ts, index.tsx or the other agent's file. Need a helper? Write it in your own file. B imports the loop helper from `./scenesA` (namespace import so a half-written A doesn't break B: `import * as A from "./scenesA"` and call through it when it exists).
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror14`.
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror14 node scripts/bridge-stills.mjs out/horror14/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 2 agents share 4 CPU threads). Contact sheet: `python3 -I scripts/sheet.py out/horror14/<you>_ out/horror14/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes (size bible in CLAUDE.md), text-zone overlap (labels y 200-430 left, captions y 1110-1460 centre, beat stamps around y 470), stray lines, empty areas, anything that could read as a ghost or a figure. 2-3 QA rounds. Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.

## Who builds what
- **shots A agent**: `src/videos/horror14/scenesA.ts` (SHOTS_A: hook, split, report, hill) + exported loop helper for the hook frame 0.
- **shots B agent**: `src/videos/horror14/scenesB.ts` (SHOTS_B: found, ward, guarded, interview, cave, question, end).
