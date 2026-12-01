# Horror 16 "Nampak Mereka, Mereka Tak Nampak" (Tinta Suluh 13, series "SIAPA YANG BAWA?" EP 5): brief for every agent (QUALITY v2 + analytics rules)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror16/`. Composition `Horror16` (1080x1920, 30 fps, 43.67 s = 1310 frames). Narration: Brian (Malay). General engine rules: `src/videos/horror8/BRIEF.md`. **Latest best practice (read first): `src/videos/horror14/scenesA.ts` + `scenesB.ts`** (caching, half-frame cuts, shot-boundary frames drawn by the earlier shot, loop helper, "katanya" amber tint). Forest/village technique: `src/videos/horror4/` and `src/videos/horror11/` (kampung, search line, Sarawak village).

## Analytics rules (these decide views)
- Frame 0 = strong, MOVING image, subject in y 760-1100 (engine hook text "3 HARI DICARI / TAK NAMPAK?" at y 300-580, then the stamp "DIA NAMPAK MEREKA", and "BINTULU · SARAWAK · KISAH BENAR" at y 660).
- A new visual idea every 2-3 s, a small reveal every 10-15 s.
- LOOP: `question` ends on the SAME composition as hook frame 0. Export from scenesA: `drawBambooNight(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB` (document the exact signature at the top of the file).

## The story (TRUE REPORTS; his claims are "katanya")
Kosmo 23/4/2023, Borneo Post 22-23/4/2023, Utusan Borneo 23/4/2023, TV Sarawak 21/4/2023: Mohammad Ajib Junaidi, 31, of Kampung Kemunting, Bintulu, Sarawak, went into the Bukit Kemunting–Sepadok forest on Thursday 20 April 2023, two days before Hari Raya Aidilfitri, to cut bamboo (buluh) for lemang. He did not come home and was reported missing at 11.17 pm. Bomba, police, APM (civil defence) and villagers searched; they found no cut bamboo and no trace of him. He was found weak at about 8.15 pm on 22 April (Hari Raya) and refused to go to hospital (he signed a refusal form). His own account to a villager (katanya): he felt he had only just entered the forest; he saw many people searching for him, close by, near his motorcycle, but nobody saw him; he recited Quran verses and then found his way home.

## NEVER DRAW / respect rules (hard)
- No ghosts, no creatures, no hands from the bushes, no faces in the leaves. The only uncanny device is that the searchers look straight past Ajib.
- The Quran recitation is shown respectfully and calmly: Ajib with eyes closed, lips moving, soft clean light, then a path opening. No Arabic text, no Quran book as a horror prop, nothing scary in that shot.
- Raya details are warm and real (pelita oil lamps, ketupat hanging, lemang cooking in bamboo over a fire), never spooky.

## Cast (`./cast`: everything from horror8 + horror11/12)
- Ajib = `penduduk(..., { t, seed, act: "stand"|"listen"|"cupEar"|"point"|"call" })` or `kawan(...)` (adult man, plain T-shirt and long trousers, cap optional); give him a parang and a gunny sack as props drawn in your own file. For "found" weak/seated, `stanley(..., { act: "slump", weak })` with no backpack (pack: false) can be used.
- Bomba/APM = `penyelamat(..., { act: "torch"|"radio"|"point" })`; villagers = `penduduk` / `kawan`; family = `keluarga` (ibu/bapa) and `mak`.
- A motorcycle (kapcai) must be drawn in your own file (see horror12/13 for a motorbike if any; otherwise draw a simple side-view underbone).

## Timeline (ALWAYS CUE()/SHOT_RANGE(), never type times)
hook 0-5.01 · intro 5.01-9.87 · missing 9.87-13.17 · search 13.17-19.31 · found 19.31-22.7 · refuse 22.7-25.0 · felt 25.0-29.1 · saw 29.1-33.6 · quran 33.6-38.75 · question 38.75-42.07 · end 42.07-43.67.
Cues: tiga nampak nampak2 | ajib hutan buluh lemang raya | pulang laporan sebelas | bomba tiada jejak | raya2 lapan ditemui lemah | enggan hospital | kepada baru | ramai motosikalnya tiada3 | baca jalan | siapa komen smash.
walkPhase: intro (Ajib walking into the forest), search (the search line). breathPhase: saw (Ajib watching, holding his breath). heartPulse: question. Dissolves at the starts of missing, found, refuse, saw, question.

## Shot plan
A (`scenesA.ts`, SHOTS_A):
- **hook**: night inside a dense bamboo grove (tall green-black culms, fallen leaves, mist); torch beams of searchers sweep between the stems from the left and right; a kapcai motorcycle parked at the forest edge in the background; the camera is at a hiding position among the stems (foreground culms blurred at the edges). At [nampak2] a beam passes right across the camera position and moves on (nobody reacts).
- **intro**: day, the edge of the Bintulu forest, Ajib parks his motorcycle and walks in with a parang and a sack (walkPhase); at [buluh] tall bamboo clumps ahead; at [lemang] a warm insert: lemang tubes leaning over a fire at a kampung house (a memory of what the bamboo is for); at [raya] ketupat and pelita being set up on a Sarawak kampung house verandah.
- **missing**: night, the kampung house with pelita lamps lit along the path (Raya eve mood), family waiting at the steps, a phone screen with no reply; at [laporan] a police counter or radio with the clock showing 11.17.
- **search**: day, the search line in the forest: Bomba, APM (orange/blue uniforms), police, villagers (walkPhase), calling; at [tiada] close on whole, uncut bamboo culms (no fresh stumps); at [jejak] wet mud with no footprints.
B (`scenesB.ts`, SHOTS_B):
- **found**: night of Hari Raya, villagers with torches at the forest edge, fireworks or pelita far behind; Ajib sits weak against a tree (slump), a villager kneels beside him; at [lemah] close on his tired face (side view).
- **refuse**: under the house lights, a medic with a clipboard; Ajib shakes his head and signs a form; at [hospital] an ambulance parked with its light turning, doors closed.
- **felt**: "katanya" amber tint + film grain: the forest in soft daylight, Ajib standing as if he has just arrived, looking around calmly, his parang still clean; at [baru] the light does not change (time feels stopped: leaves hanging still, a dragonfly frozen mid-air drifting slowly).
- **saw**: still in the tint: POV from inside the bamboo; close by, searchers near his parked motorcycle calling, torches; Ajib (visible to us, half hidden by stems) watches them (breathPhase); at [tiada3] one searcher looks straight at his spot, then turns away.
- **quran**: soft clean light, respectful: Ajib with eyes closed, lips moving (no text), calm; at [jalan] the bamboo parts into a clear path with the kampung lights at the end, and he walks out.
- **question**: back to the hook composition (import from scenesA): the bamboo grove at night with sweeping torch beams and the motorcycle; ends EXACTLY on hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Bamboo grove (culm nodes, peeling sheaths, leaf litter, thin culms swaying, dead culms leaning), forest floor (roots, ferns, mud, puddles, leeches, ants, millipedes), insects (fireflies, moths in beams, cicadas), birds (hornbill silhouette far, bulbul), Sarawak kampung (stilt house, zinc roof, pelita on bamboo poles, ketupat, lemang fire smoke, water jars, motorcycles, cats), searchers' gear (radios, torches, parang, rope, reflective tape).

## Rules for parallel work
- Edit ONLY your own file (scenesA.ts or scenesB.ts). Do not touch types.ts, kit.ts, cast.ts, Horror16.tsx, timeline.json, words.ts, scenes.ts, index.tsx or the other agent's file. B imports the loop helper via `import * as A from "./scenesA"` with a fallback.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror16`.
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror16 node scripts/bridge-stills.mjs out/horror16/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; ≤ 4 rounds). Contact sheet: `python3 -I scripts/sheet.py out/horror16/<you>_ out/horror16/<you>_sheet.jpg`. LOOK at your stills and fix sizes, text-zone overlap (labels y 200-430 left, captions y 1110-1460 centre, beat stamps around y 470, keep right 150 px of y 900-1600 clear), stray lines, empty areas, anything that could read as a ghost.
- In-shot hard cuts on half-frame boundaries; the frame straddling a shot boundary is drawn by the earlier shot (see horror15/scenesB.ts once it exists, or horror14).
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, detail list per shot, cue sync, sheet path, s/still, known issues.

## Who builds what
- **shots A agent**: `scenesA.ts` (SHOTS_A: hook, intro, missing, search) + exported loop helper.
- **shots B agent**: `scenesB.ts` (SHOTS_B: found, refuse, felt, saw, quran, question, end).
