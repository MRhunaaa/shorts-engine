# Horror 10 "14 Hari di Batu Putih" (Tinta Suluh 07): brief for every agent (QUALITY v2 + analytics rules)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror10/`. Composition `Horror10` (1080x1920, 30 fps, 59.25 s = 1778 frames). Narration: Brian (Malay). Same engine as Horror8/9 (general rules: `src/videos/horror8/BRIEF.md`; this file overrides story, shots and kit).

## Analytics rules
Voice from 0 s, no title card, frame 0 = strong readable image with the subject in y 760-1100 (engine text "HILANG / 14 HARI" at y 300-700 during the hook), a new visual idea every 2-3 s (internal `cuts()`), ends on a question.

## The story (TRUE; do not invent facts on screen)
Sources: Sinar Harian kronologi 7/6/2026 (Bernama), Berita Harian SG 8/6/2026, Harian Metro 6/6/2026. Jaslinda Saludin, 49, joined the Trans Spencer Chapman expedition on Gunung Batu Putih (Tapah, Perak; 1,800-2,000 m, cold mossy montane forest) with 13 hikers and 2 forest guides (malim gunung), starting 2 am on 23 May 2026. She stopped at a camp with a sick hiker and a guide; on 24 May she went on ALONE to the summit; last seen by the guide at 7.30 am. At the summit the sweeper guide Hafiz found words written on the ground: "HAFIZ AMBIK GAMBAR AKAK DH SAMPAI". A Perhilitan wildlife camera ("Kamera 1") recorded her passing at 11.22 am on 24 May, but never recorded her coming back. Search: Bomba STORM team flown in by AW139 helicopter, drones, police, PGA, forestry, 22 Semai Orang Asli volunteers; footprints, a water bottle and sweet wrappers found off-trail. On 6 June ~5 pm two Orang Asli men going fishing found her by a river near Kampung Lubuk Gaharu, Pos Musoh: weak, staggering, carrying a plastic bag of plants incl. mushrooms, crying for help; taken to the Tok Batin's house, then Hospital Tapah. She had not eaten for two weeks; drank forest water and water from pitcher plants (periuk kera); still in warm clothes. The Tok Batin said she often felt someone around was calling her name and heard something like a whistle, but when she looked, nobody was there. (She herself reportedly said there was no mystical disturbance: never show any creature.)

## Cast (`./cast`)
jaslinda() (NEW, being drawn by the cast agent; signature fixed; acts hike/write/drink/stagger/sit/listen/cry), penyelamat() (Bomba/STORM), penduduk() (Orang Asli men; old = Tok Batin), kawan() (expedition hikers, malim gunung), phoneHands(), bunga(). Sizes via sizeFor.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-5.58 · place 5.58-8.46 · team 8.46-12.92 · alone 12.92-16.39 · note 16.39-21.6 · camera 21.6-27.8 · search 27.8-33.31 · found 33.31-39.71 · survive 39.71-44.2 · voices 44.2-52.72 · question 52.72-57.65 · end 57.65-59.25.
Cues: nota puncakHook tapah jaslinda ekspedisi seorang tulisan hafiz sampai kamera sebelas patah dron heli asli duaMinggu hari14 memancing jumpa lemah menangis takMakan airHutan periuk tokBatin nama wisel tengok tiada kau menyahut komen smash. Walks: alone, search. Breath: found..survive. Heart: question. Mist: hook, alone..search, voices..question.

## Shot plan
A (scenesA.ts):
- **hook**: dawn above the clouds on the summit ridge of Gunung Batu Putih: frame 0 = CLOSE on bare summit soil/rock among moss and stunted mossy trees, with fresh scratch marks in the soil and a dropped stick (subject y 760-1100), cloud sea below, cold wind in the moss. Slow push-in. At [nota] the scratches catch the first light.
- **place**: establishing: the Titiwangsa range, Gunung Batu Putih's mossy summit above cloud, Tapah's lowland lights and the Batang Padang valley far below, a waterfall thread, a power station dam (Kuala Woh) tiny in the valley.
- **team**: 2 am start: a line of headlamps (14 hikers + 2 guides, kawan) on a forest trail, packs, poles, breath vapour; at [jaslinda] the camera finds her among them (jaslinda act hike, headlamp).
- **alone**: morning: she climbs alone through mossy cloud forest (walkPhase, foot-locked), roots, moss-draped trees, pitcher plants; a fork in the trail; she disappears into cloud at the end.
- **note**: the summit: [tulisan] a guide (kawan) crouches and looks at writing in the soil; DO NOT draw the words yourself, the ENGINE writes "HAFIZ AMBIK GAMBAR AKAK DH SAMPAI" big at y 860-1000 from [hafiz]: draw the soil patch there (scratched lines, a stick, footprints, moss edge) so the engine text sits on it; the summit marker (a simple concrete/wood marker, text "G. BATU PUTIH" crisp) behind, cloud around.
- **camera**: a Perhilitan camera trap strapped to a tree: [kamera] cut to the camera's infrared view (grainy green-grey, IR palette) with an on-screen timestamp "24/05/2026 11:22:07" crisp: her figure passing left to right; [patah] the same view, empty, timestamps ticking on (hours/days later), leaves moving, nothing comes back.
B (scenesB.ts):
- **search**: [dron] a drone over the canopy with its light, [heli] an AW139-like rescue helicopter hovering over the ridge in cloud (rotor blur), [asli] Orang Asli volunteers and Bomba walking the forest in a line (walkPhase), footprints and a water bottle found.
- **found**: late afternoon by a jungle river near Kampung Lubuk Gaharu: two Orang Asli men with fishing rods/net walk along the bank; [jumpa] they see her across the shallows; [lemah] she staggers (jaslinda act stagger, weak 0.9, plastic bag of plants), [menangis] she cries (act cry), they rush to help (no faces of distress in close-up; medium shots).
- **survive**: memory cuts: [takMakan] empty food wrappers in her hand, [airHutan] she cups stream water (act drink), [periuk] CLOSE on a pitcher plant cup tipping water into her mouth (crisp Nepenthes detail).
- **voices**: night, mossy forest in fog, she sits against a root (act sit, then listen at [nama]): the trees seem to lean; [wisel] she turns sharply (act listen), a faint ripple of light; [tengok] the camera pans to where she looks: empty fog, nobody (TIADA SESIAPA stamp). Absolutely no figure.
- **question**: the same foggy forest at night, slow push-in on a gap between trees, wind in moss, a single dropped trail ribbon; nobody; [smash] → end.
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Montane mossy forest: stunted gnarled trees thick with moss and lichen, beard moss hanging, ferns, tree ferns, rhododendron, pitcher plants (Nepenthes) hanging and ground cups, orchids, bamboo thickets, roots as steps, wet rocks, puddles, mud, leaf litter, fungi, cloud drifting through trunks, dew drops, spider webs, beetles, moths, birds (laughingthrush), squirrels, flagging ribbons, trail markers, camp tarps, cooking pots, headlamps, poles. River kit: boulders, shallows, ripples, rapids, kingfisher, dragonflies, bamboo, fishing rods, a raft, Orang Asli huts with bamboo walls and attap roof, smoke.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror10.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror10` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror10 node scripts/bridge-stills.mjs out/horror10/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=H10Cast ... out/horror10/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror10/<you>_ out/horror10/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.



## Who builds what
- **cast agent**: `src/videos/horror10/cast.ts` (replace jaslinda's TEMPORARY body; keep the signature; you may add helpers) + `CastSheet.tsx` (composition H10Cast; register already done).
- **shots A agent**: `src/videos/horror10/scenesA.ts` (SHOTS_A: hook, place, team, alone, note, camera).
- **shots B agent**: `src/videos/horror10/scenesB.ts` (SHOTS_B: search, found, survive, voices, question, end).
