# Horror 11 "Kakak" (Tinta Suluh 08, series "SIAPA YANG BAWA?" EP 2): brief for every agent (QUALITY v2 + report playbook)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror11/`. Composition `Horror11` (1080x1920, 30 fps, 43.98 s = 1319 frames). Narration: Brian (Malay). Same engine as Horror8-10 (general rules: `src/videos/horror8/BRIEF.md`; this file overrides story, shots and kit). Strategy report: `/home/user/karakter/reports/Strategi viral Tinta Suluh.md` (read its "playbook" section: frame-0 hook, micro-payoff every 10-15 s, loop ending).

## Playbook rules applied here
- Frame 0 = strong, MOVING image with the subject in y 760-1100 (engine text "2 BUDAK, 5 TAHUN / HILANG" at y 300-700). Movement in the first frame (rain drops, a swinging slipper strap, mist) is mandatory.
- New visual idea every 2-3 s (internal `cuts()`), a small reveal every 10-15 s.
- LOOP ENDING: the last shot ("question") must end on the SAME composition as frame 0 of the hook (two pairs of small slippers on the big rock at dawn in mist), so the replay loops seamlessly.

## The story (TRUE; do not invent facts on screen)
Sources: Astro Awani 7/12/2025, Berita Harian 6-7/12/2025, Harian Metro 6/12/2025, RTM 7/12/2025, SirapLimau recap. Kampung Pasir Pandak, Santubong (near Kuching, Sarawak; coastal kampung under Gunung Santubong). Fri 5 Dec 2025 ~9 am: two 5-year-old girls (cousins) went to their grandmother's house 50 m from home to play with cousins. ~11 am a father noticed they were not at the play area. Family + 70+ villagers searched until 4 pm, police report ~6 pm, Bomba + police SAR; heavy rain and poor visibility forced a pause at 11.40 pm; resumed 8 am. Sat 6 Dec ~9 am villagers found them at "Batu Merah" at the end of the village, about 3 km from the grandmother's house, sitting on a rock near a hilly area, cold, unhurt; taken to Hospital Umum Sarawak. Asked how they got there, they said a "kakak" (big sister) took them "bersiar-siar", but they did not know who she was (father's account to the media). Police advised parents to watch children near drains/water.
MINORS: names never shown; their faces never in close-up and never distressed (show from behind, side, at distance, small in frame). The "kakak" is ONLY the children's words: NEVER draw her, no figure, no shadow person, no creature. The eerie device is ABSENCE: one girl's hand raised as if held by someone who isn't there (kanak holdUp), footprints of two small children only, a gap between them.

## Cast (`./cast`)
kanak() (NEW, drawn by the cast agent; act walk/play/sit/cold/stand, holdUp, wet), mak() (horror7: grandmother/mother in tudung), kawan() (fathers, young villagers), penduduk() (villagers), penyelamat() (Bomba), sizeFor("child"/"adult", ...).

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-6.42 · place 6.42-9.11 · nenek 9.11-14.0 · missing 14.0-17.26 · search 17.26-22.5 · found 22.5-27.91 · rock 27.91-31.71 · asked 31.71-35.97 · kakak 35.97-39.85 · question 39.85-42.38 · end 42.38-43.98 (black; engine card).
Cues: malam dijumpa kakakHook jalan santubong disember sepupu nenek limaPuluh sebelas ayah takAda tujuhPuluh bomba polis hujan esok sembilan jumpa tigaKm batu bukit sejuk cedera ditanya sama kakak kenal siapa kau siapaQ komen smash. Walks: nenek (girls), search (search line), kakak (girls). Breath: rock. Heart: question. Mist: hook, found..rock, kakak..question.

## Shot plan
A (scenesA.ts):
- **hook**: dawn, a big reddish rock ("Batu Merah") on a hillside at the edge of the kampung, mist, wet ferns: frame 0 = CLOSE on two pairs of small slippers (pink + yellow) on the rock, rain drops falling, a slipper strap swinging slightly (movement). At [dijumpa] slow pull-back reveals the rock and the misty hill; at [kakakHook] a breeze moves the ferns toward the forest edge (nothing there).
- **place**: Gunung Santubong at dawn above a coastal Sarawak Malay kampung (wooden stilt houses, zinc roofs, coconut palms, a river mouth, fishing boats, the South China Sea shimmer), mist on the mountain.
- **nenek**: morning, the grandmother's house (wooden, verandah, potted plants, clothesline, a cat), the two girls (kanak, holding hands, walk) skip from one house to the other (50 m, label shows it), cousins playing in the yard, nenek (mak act stand) on the verandah; at [limaPuluh] a top-down "map" style cut showing the two houses 50 m apart (dotted path).
- **missing**: 11 am: the empty play area by a drain/longkang (a stick, a leaf boat in the water, two small footprints in mud), a father (kawan) stands looking around, hand shading his eyes; at [takAda] cut: an empty yard, a swing moving by itself in the breeze.
B (scenesB.ts):
- **search**: [tujuhPuluh] dusk to night: a long line of villagers with torches along the kampung edge and the forest, [bomba] a Bomba truck and rescuers, [polis] police with a radio, [hujan] heavy rain at night, torch beams through rain, a rescuer signalling to stop (pause at 11.40 pm: a wristwatch close-up 11:40 in rain).
- **found**: dawn, rain stopped, mist: villagers climbing the hill path; at [jumpa] they stop: far up, the two small girls sitting on the big red rock (small in frame, side view), a villager calls back down; at [tigaKm] a top-down map-like cut: dotted line 3 km from the grandmother's house to Batu Merah over the hill (crisp labels: RUMAH NENEK, BATU MERAH, 3 KM).
- **rock**: medium-wide on the rock: the two girls sitting close (kanak act cold, wet 0.6), a villager draping a sarong/jacket over them from behind, [cedera] a Bomba rescuer kneels checking (no faces of the children visible: angle from behind/side).
- **asked**: later, a calm scene at home: the girls wrapped in towels on a mat, backs to camera, adults (kawan father, mak nenek) kneeling to ask; [sama] both girls point the same direction: toward the window and the hill.
- **kakak**: memory, desaturated/red tint: the two girls walking hand in hand up the hill path at dusk from behind, one girl's other hand raised up and forward (kanak holdUp 1) as if held by someone taller who is NOT there; only two pairs of small footprints in the mud; at [kenal] the camera stops; the empty space beside them.
- **question**: back to the hook composition: the two pairs of slippers on Batu Merah in dawn mist, slow push-in, heartbeat pulse; it must END on the same framing as hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Sarawak coastal kampung: wooden stilt houses on posts, zinc/attap roofs with rust, louvre windows, verandah railings, potted bunga kertas, clotheslines with batik sarongs, longkang drains, plank bridges, coconut and banana trees, a pondok, motorbikes, chickens, cats, a swing (buaian) under a tree, rambutan tree, river mouth with boats and nipah palms, mangrove, Gunung Santubong peak silhouette, mist, rain puddles, frogs, dragonflies, egrets, kingfisher. Hill/forest: ferns, red laterite rock (Batu Merah), mossy boulders, rubber trees, belukar scrub, wet leaves, snails, ants, spider webs with rain drops.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror11.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror11` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror11 node scripts/bridge-stills.mjs out/horror11/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=H11Cast ... out/horror11/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror11/<you>_ out/horror11/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.




## Who builds what
- **cast agent**: `src/videos/horror11/cast.ts` (replace kanak's TEMPORARY body; keep the signature) + `CastSheet.tsx` (composition H11Cast, registered).
- **shots A agent**: `src/videos/horror11/scenesA.ts` (SHOTS_A: hook, place, nenek, missing).
- **shots B agent**: `src/videos/horror11/scenesB.ts` (SHOTS_B: search, found, rock, asked, kakak, question, end).
