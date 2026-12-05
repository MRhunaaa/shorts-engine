# Horror 21 "Tualang Kebal" (Tinta Suluh 18): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror21/`, composition `Horror21` (1080x1920, 30 fps, 47.87 s = 1436 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror16/` … `horror20/` (scenesA/B: offscreen caching, half-frame cuts, frame straddling a boundary drawn by the earlier shot, loop helper, `chain()` in horror19). Forest/village/road technique: `horror16`, `horror18`, `horror19`.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "4 KALI GAGAL / POKOK "KEBAL"" at y 300-560, then the stamp "120 TAHUN BERDIRI" and "GUA MUSANG · KELANTAN · KISAH BENAR" at y 660. New visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawTualangHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB` (document the signature at the top).

## The story (TRUE REPORTS: Sinar Harian ×2, Utusan, Kosmo ×3, Feb 2026)
- A tualang tree about 60 m tall and over 120 years old stood near Kampung Sungai Bayu, on the Gua Musang–Kuala Krai road in Kelantan. It was a local landmark.
- It sat right on the alignment of the LTU (Lebuhraya Tengah Utara) Package 2A highway. Sinar Harian reported four earlier attempts to fell it had failed, over nearly two years.
- Locals called it "kebal" and "berpenunggu" (local belief). One outlet reported a worker's claim that people involved got fever for over a week; this is a claim only.
- On 5 Feb 2026, about 40 workers gathered from 9.15 am. Before starting, the team held solat hajat and Quran recitation. Nearly three hours later the tree fell.
- The Forestry Department gave permission, and Sahabat Alam Malaysia (SAM) criticised the loss of a heritage tree. Sections of the trunk were replanted ("disemadi") in the project area.

## NEVER DRAW / respect rules
- No spirits, faces in the bark, shadows or creatures.
- The prayer is respectful and calm: men in a line, heads bowed, no Arabic text, no book as a prop, nothing scary in that shot.
- Never show the prayer "causing" the fall: keep "selepas" timing only.
- Workers stay unharmed; there are no accidents.

## Cast (`./cast`: horror8 + horror11/12)
Workers = `kawan`/`penduduk` with hard hats and hi-vis vests (draw them); villagers = `penduduk` (old: true for elders); officials = `kawan` with a clipboard. Heavy machinery (excavator, crane, chainsaws) drawn in your own file, simple and correct.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-5.34 · tree 5.34-10.94 · road 10.94-16.02 · belief 16.02-21.81 · crew 21.81-24.55 · prayer 24.55-28.52 · fall 28.52-31.83 · permit 31.83-37.5 · replant 37.5-41.34 · question 41.34-46.27 · end 46.27-47.87.
Cues: empat gagal kebal | tualang meter seratus | lebuh tegak | berpenunggu demam | februari pekerja2 | solat | tiga tumbang | perhutanan kesal warisan | ditanam | berpenunggu2 besar komen smash.
walkPhase: crew. breathPhase: belief. heartPulse: question. Dissolves at the starts of road, belief, crew, permit, question.

## Shot plan
- **hook**: frame 0 = dusk, looking up at the giant tualang: a pale smooth trunk rising out of frame, huge buttress roots, a chainsaw lying on a root, cut marks (a shallow notch) in the bark, mist, bees' combs high in the branches (tualang trees host wild bee hives), leaves falling (movement). At [empat] four notch marks; at [kebal] slow push-in on the trunk.
- **tree**: wide: the tualang towering over the forest edge and the old road, a scale figure (villager) at its foot; at [meter] a measuring line up the trunk "60 M"; at [seratus] a ring-count/growth motif or simply the bark texture.
- **road**: the cleared highway alignment: survey pegs, an excavator, red earth cut, the tree right in the middle of the line; at [tegak] the machines parked around it, days passing (shadow sweep).
- **belief**: dusk, villagers at a roadside stall looking at the tree, a worker sitting under it, uneasy (breathPhase); at [demam] a worker wrapped in a sarong, a thermometer/medicine on a table (claim, amber "dakwaan" tint).
- **crew**: morning 5 Feb: about 40 workers in hard hats and hi-vis walking to the tree (walkPhase), a crane and chainsaws.
- **prayer**: the workers standing in a line, heads bowed, hands raised in doa, calm soft light; respectful.
- **fall**: chainsaws and a crane rope; a long creak; at [tumbang] the giant falls in slow, eased motion, leaves and dust bursting; birds take off.
- **permit**: an office desk: a letter with "JABATAN PERHUTANAN" (no real crest) and a stamp; then at [kesal] an environmental group's banner "WARISAN" held by two people (no real logo).
- **replant**: trunk sections being placed upright in the project area by a crane, a small sign "TUALANG 120 TAHUN"; workers stand back.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror21`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror21 node scripts/bridge-stills.mjs out/horror21/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds); sheet `python3 -I scripts/sheet.py out/horror21/<you>_ out/horror21/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Watch for hard-edged black areas in the lower frame. Never run a full render; never kill processes you didn't start.
