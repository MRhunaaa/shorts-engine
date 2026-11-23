# Horror 05 "Pokok Terap" (Tinta Suluh 02): brief for every agent

Project root: `/home/user/karakter/shorts-engine` (Remotion, Linux, 4 CPU threads shared). Video folder: `src/videos/horror5/`.
Composition `Horror5` (1080x1920, 30 fps, 60.5 s = 1815 frames). Cast QA composition `H5Cast`. Narration in **Bahasa Melayu**.
The approved Episode 1 is `src/videos/horror4/` (same engine, same look, same bar): study its scenesA/B/C.ts + cast.ts first.

## The story (TRUE, documentary; do not invent facts on screen)
Sources: Utusan Malaysia 17/1/2022 ("'Makhluk halus sorok saya'"), The Star 15/1/2022 citing Kosmo!.
On 12 January 2022 a 13-year-old boy (NEVER named on screen, never a readable face) went to the bushes near his house at Kampung Pasir Linggi, Gua Musang, Kelantan, to urinate, and did not come back. Villagers and police searched; his family also called 8 Islamic medical practitioners. They said he was at a terap tree about 40 m from the house, near the river; the tree is about 9 m tall and was there before the family came (20 years). They read the Quran and called the azan. He was found at 5.30 pm (police chief) by a villager at a bridge about 2 km from home, weak and confused, after about 30 hours. He remembers nothing; it felt like sleeping for an hour. He believes beings hid him. He now lives with his father in Machang.
The supernatural is only his/the healers' belief. Show the "hiding" only as a dreamlike memory shot; never show a creature.
Words + timings: `words.ts`; cues: `timeline.json` (read times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist from types.ts).

## Read before you draw (mandatory)
1. `docs/Horror Quality Standard - calm, smooth, synced.md`, `docs/Lessons Learned & Mistakes.md` (esp. 37, 38, 40, 43, 44).
2. Contract: `src/videos/horror5/types.ts`, `kit.ts`, `cast.ts` (signatures FIXED), `timeline.json`, `Horror4.tsx` (engine: dark/lit passes × light map, 5-subframe motion blur, beams+dust, ink dissolves at TL.dissolves, typewriter captions, lower-third labels top-left y 300-430, beat stamps y 470-620).
3. The approved previous episode for technique: `src/videos/horror3/scenesA.ts`, `scenesB.ts`, `scenesC.ts` (two-pass painting with `p.mode`/`lit(p)`, parallax `L(depth)`, lights, `cuts()`, idle life, micro-detail, offscreen caches) and `src/videos/horror3/cast.ts` (carving detail into silhouettes: `cv()`, `tn()`, near-leg/near-arm redraw). Copy techniques, make everything new for this story (Malaysian kampung + oil-palm estate, not Javanese mountain).
4. `src/videos/horror2/rig.ts` = side-view rig (sideFigure, SidePose: dir, walk, sit, lean, head, reachF/B (IK), gripF/B, idle, look, jaw, breath).

## Shot plan (cue names in brackets)
A (scenesA.ts, owner also of cast.ts + CastSheet.tsx):
- **hook** 0-4.85: night, behind a kampung stilt house: the teen's silhouette stands at the edge of dark bushes; beyond, the huge terap tree with buttress roots against a misty river and moon. Frame 0 shows both. At [hookSejam] the teen's head slowly tilts as if drowsy.
- **title** 4.85-9.4: the engine draws the red title over a 62%-dark bg: slow, dim establishing shot of the kampung at night (stilt houses, coconut palms, rubber/oil-palm edge, a surau, river glint).
- **semak** 9.4-16.45: Kampung Pasir Linggi at night, wide: the teen walks (walkPhase) from the house's back stairs (yellow kitchen light, clothesline) across the yard toward the bushes; at [kecil] he steps into the bush, which closes behind him. Crickets on.
- **gone** 16.45-17.85: same framing, the bushes empty and still; crickets have stopped (cricketsOn 0): a silence beat.
- **search** 17.85-23.6: villagers with torches (orangKampung) and police (polis, PDRM patrol car with a slow eased blue beacon) search the bushes and riverbank; at [keluarga]/[lapan] a line of 8 healers (ustaz) in kopiah/jubah walks into frame with lanterns.
B (scenesB.ts):
- **tree** 23.6-33.9: the terap tree, slow tilt from the buttress roots up to the crown (9 m: people beside it ≈ 0.18 of its height), the river behind; at [empatPuluh] the house lights visible far left (40 m); at [sebelum] an older, overgrown look (moss, vines) for "it was there before the family came".
- **prayer** 33.9-36.75: healers sitting on mats near the roots, reading the Quran (ustaz act "read", lanterns, rehal stands); at [azan] one stands and calls the azan (act "azan"). Calm, reverent, no spooky effect on the prayer itself.
- **bridge** 36.75-43.95: 5.30 pm golden light, a small concrete/wood kampung bridge over a stream; the teen sits weak at the bridge rail (remaja weak 1, breathPhase), a villager crouches by him. LEMAH/BINGUNG stamps y 470-620: keep heads below.
- **memory** 43.95-48.95: dreamlike (tint "red" allowed): the teen asleep curled in the hollow between two buttress roots, roots like dark walls, sky above slowly passing from night to day to dusk (eased, slow); he wakes at [disorok]? no: stays asleep; the DISOROK? stamp comes at [disorok].
- **leave** 48.95-53.0: the family house at dusk, shuttered; a loaded car drives away down the kampung road (to Machang); the terap crown on the horizon.
- **night** 53.0-57.5: POV at night facing the bushes with the terap silhouette behind; heartPulse zoom; crickets stop at [tumpang]; nothing appears. The engine smashes to black at [smash].
- **end** 57.5-60.5: black (end card).

## THE BAR (user: "detail kecil yang banyak, ukuran sempurna, gak kegedean, gak ngacak, gak aneh, harus bagus, lebih kerasa")
- **Density:** every shot gets 40+ distinct small details, many of them alive (slow, eased, deterministic). Palm-estate kit: frond-base "boots" on trunks with ferns + moss inside, fallen dry fronds, fruit bunches (tandan) and loose fruitlets on the ground, harvesting paths, drainage ditches with water + reflections, frogs, fireflies, moths at torches, beetles, spiders + webs between fronds, monitor lizard (biawak) in the ditch, owls, bats, night birds, cicadas on trunks, termite mounds, mushrooms on rotting trunks, leaf litter, puddles, tyre ruts, wheelbarrow, fruit-collection platform, numbered blocks on trunks (paint marks), mist bands. Kampung kit: zinc roofs with rust streaks, stilt houses, louvre windows, curtains moving, clothesline, motorbike (kapcai), helmet on the seat, chickens, cats, coconut trees, banana trees, bougainvillea, longkang drain, street lamp, power lines + birds on them, surau, signboards. Layer details at 3+ parallax depths (0.6 / 1.0 / 1.6) with fog/haze between layers.
- **Sizes (the user always checks):** standing adult wide = 0.35 H (672 px), medium = 0.6 H, close-up head = 0.45 H. Head = 0.13 of body (the rig does this; NEVER scale a head separately). Nathiah = SIZE.nenek × adult, child = SIZE.budak × adult (child at the same depth as her). Same person = same size within a shot type. Props in real proportion (egrek pole ≈ 1.6 × his height, water bottle ≈ 0.11 × height, oil palm trunk 4-8 m so a crown is ≈ 2.5-4 × a person). Farther = smaller AND higher on the ground plane. Nothing oversized, nothing floating, no random placement over the action.
- **Calm + smooth:** only eased motion (move/settle), no per-frame random, no fast moves, no flashes (the engine owns the only sting at the smash). Everyone breathes (idle). Palm fronds sway with `breeze(t)`.
- **Readable:** frame 0 of each shot shows its subject. Text zones: header + labels y 200-430 left (x < 700), beat stamps y 460-620 centre, captions y 1110-1460 centre (calm background there, no key action), bottom 22 % (y > 1500) and right 150 px between y 900-1600 = TikTok/Shorts UI (nothing important). Put key action in y 620-1100 and keep faces out of the stamp band.
- **Look:** "TINTA SENTER" of Horror 1-3: dark pass = moonlit navy, lit pass = cream paper woodcut ink, the light map decides what is seen. Code-drawn only (no images). Palette `p.*`. Red only for the beats / memory tint.
- **Performance:** keep a full-res frame ≤ ~2.5 s (5 sub-frames!). Pre-render STATIC detail (trunk rows, ground litter, distant tree lines, houses) ONCE into module-level offscreen canvases cached per pass (`p.mode`) and per layer; drawImage them with parallax; draw only moving details live. Never `ctx.filter = blur` over layers made of thousands of strokes; blur only small fg pieces or pre-blur into the cache. Deterministic: `hash()` seeds, never Math.random.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror5.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror5` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror5 node scripts/bridge-stills.mjs out/horror5/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=H5Cast ... out/horror5/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror5/<you>_ out/horror5/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.
