# Horror 06 "Suara dari Gaung" (Tinta Suluh 03): brief for every agent

Project root: `/home/user/karakter/shorts-engine` (Remotion, Linux, 4 CPU threads shared). Video folder: `src/videos/horror6/`.
Composition `Horror6` (1080x1920, 30 fps, 56.0 s = 1680 frames). Narration in **Bahasa Melayu**.
The approved Episode 1 is `src/videos/horror4/` (same engine, same look, same bar); `src/videos/horror3/` is the mountain/hiker episode (its scenes have montane forest, ravine + rope rescue techniques you should reuse).

## The story (TRUE, documentary; NOTHING supernatural is claimed)
Sources: Utusan Malaysia 1/7/2026, Sinar Harian 1/7/2026, Sinar Plus, RTM 1/7/2026.
A 34-year-old man hiked Gunung Jerai (Yan, Kedah) ALONE, around 4 pm on a Sunday; he slipped and fell into a ravine near Padang Tok Sheikh; all his belongings, including his phone, were lost, so he could not contact anyone. On Tuesday three other hikers on the edge heard a voice calling for help from the ravine, about 15-20 m below. Bomba (BBP Guar Chempedak, 9 firefighters, an FRT truck, EMRS, 4x4) got the call at 7.30 pm and arrived 8.02 pm; they called him from the top of the edge and got NO answer. They went down with a rope system and found him about 20 m from the edge, safe and not seriously injured; he was hauled up in a body harness at 9.37 pm, then sent to Hospital Sultan Abdul Halim, Sungai Petani.
The horror is real: the unseen voice, and the silence when rescuers called. Never show anything supernatural.
Words + timings: `words.ts`; cues: `timeline.json` (read times only via CUE / SHOT_RANGE / walkPhase / breathPhase / heartPulse / cricketsOn / mist).

## Read before you draw (mandatory)
1. `docs/Horror Quality Standard - calm, smooth, synced.md`, `docs/Lessons Learned & Mistakes.md` (esp. 37, 38, 40, 43, 44).
2. Contract: `src/videos/horror6/types.ts`, `kit.ts`, `cast.ts` (signatures FIXED), `timeline.json`, `Horror4.tsx` (engine: dark/lit passes × light map, 5-subframe motion blur, beams+dust, ink dissolves at TL.dissolves, typewriter captions, lower-third labels top-left y 300-430, beat stamps y 470-620).
3. The approved previous episode for technique: `src/videos/horror3/scenesA.ts`, `scenesB.ts`, `scenesC.ts` (two-pass painting with `p.mode`/`lit(p)`, parallax `L(depth)`, lights, `cuts()`, idle life, micro-detail, offscreen caches) and `src/videos/horror3/cast.ts` (carving detail into silhouettes: `cv()`, `tn()`, near-leg/near-arm redraw). Copy techniques, make everything new for this story (Malaysian kampung + oil-palm estate, not Javanese mountain).
4. `src/videos/horror2/rig.ts` = side-view rig (sideFigure, SidePose: dir, walk, sit, lean, head, reachF/B (IK), gripF/B, idle, look, jaw, breath).

## Cast
Everything comes from `./cast` (re-exports): `hiker` / `friend` / `headlampCone` (horror3, full trekking kit) and `bomba` / `torchConeOf` (horror4). Put new props (rope system, harness, scattered gear, phone, FRT truck) in YOUR shot file.

## Shot plan (cue names in brackets)
A (scenesA.ts):
- **hook** 0-4.2: night, the bottom of a rocky ravine: the man sits slumped among boulders and ferns (hiker weak 1), tiny against the cliff; far above, the rim against a misty sky. Frame 0 shows him.
- **title** 4.2-6.1: dim establishing shot under the 62%-dark title: Gunung Jerai's silhouette above the Kedah rice plains at dusk, cloud on the summit.
- **climb** 6.1-12.4: Sunday 4 pm, montane forest trail (Padang Tok Sheikh area: grassland patches, pines, ferns, a signboard), the man hikes up ALONE (walkPhase), backpack + pole.
- **fall** 12.4-16.6: at [tergelincir] his foot slips at the edge (eased, never violent or graphic), pebbles + soil fall; at [jatuh] the camera eases down into the ravine (no body impact shown).
- **lost** 16.6-21.0: the ravine floor in daylight-into-dusk; his backpack, cap and a dark phone lie far up the slope out of reach; he sits weak, breathing (breathPhase).
- **rim** 21.0-29.0: Tuesday afternoon, three hikers walk the rim path (walkPhase); at [terdengar] they stop; one turns to the ravine (≥0.8 s); at [dariDalam] all three look down over the edge.
B (scenesB.ts):
- **bomba** 29.0-36.0: night 7.30 pm: the FRT truck's lights through the trees, bomba with headlamps/torches at the rim; at [memanggil] one cups his hands, calling down into the black ravine; beams probe the dark.
- **silence** 36.0-37.3: "Tiada jawapan": the beams in the black ravine, everything still, crickets cut (cricketsOn 0). Hold.
- **rope** 37.3-41.2: a firefighter in harness abseils down the wet rock face on a rope (anchored to a tree at the top), headlamp beam on the rock; [duaPuluh] label.
- **found** 41.2-44.3: the headlamp beam finds the man sitting against a boulder, alive; he lifts a hand. SELAMAT stamp at [selamat] (keep heads below y 620).
- **haul** 44.3-48.4: 9.37 pm, the man in a body harness is hauled up over the rim by the team, torches, the truck's lights.
- **trail** 48.4-53.05: the empty trail at dusk, a lone backpack strap? NO (not reported): just the empty trail sign and the mist; heartPulse not used here; smash at [smash].
- **end** 53.05-56.0: black (end card).

## THE BAR (user: "detail kecil yang banyak, ukuran sempurna, gak kegedean, gak ngacak, gak aneh, harus bagus, lebih kerasa")
- **Density:** every shot gets 40+ distinct small details, many of them alive (slow, eased, deterministic). Palm-estate kit: frond-base "boots" on trunks with ferns + moss inside, fallen dry fronds, fruit bunches (tandan) and loose fruitlets on the ground, harvesting paths, drainage ditches with water + reflections, frogs, fireflies, moths at torches, beetles, spiders + webs between fronds, monitor lizard (biawak) in the ditch, owls, bats, night birds, cicadas on trunks, termite mounds, mushrooms on rotting trunks, leaf litter, puddles, tyre ruts, wheelbarrow, fruit-collection platform, numbered blocks on trunks (paint marks), mist bands. Kampung kit: zinc roofs with rust streaks, stilt houses, louvre windows, curtains moving, clothesline, motorbike (kapcai), helmet on the seat, chickens, cats, coconut trees, banana trees, bougainvillea, longkang drain, street lamp, power lines + birds on them, surau, signboards. Layer details at 3+ parallax depths (0.6 / 1.0 / 1.6) with fog/haze between layers.
- **Sizes (the user always checks):** standing adult wide = 0.35 H (672 px), medium = 0.6 H, close-up head = 0.45 H. Head = 0.13 of body (the rig does this; NEVER scale a head separately). Nathiah = SIZE.nenek × adult, child = SIZE.budak × adult (child at the same depth as her). Same person = same size within a shot type. Props in real proportion (egrek pole ≈ 1.6 × his height, water bottle ≈ 0.11 × height, oil palm trunk 4-8 m so a crown is ≈ 2.5-4 × a person). Farther = smaller AND higher on the ground plane. Nothing oversized, nothing floating, no random placement over the action.
- **Calm + smooth:** only eased motion (move/settle), no per-frame random, no fast moves, no flashes (the engine owns the only sting at the smash). Everyone breathes (idle). Palm fronds sway with `breeze(t)`.
- **Readable:** frame 0 of each shot shows its subject. Text zones: header + labels y 200-430 left (x < 700), beat stamps y 460-620 centre, captions y 1110-1460 centre (calm background there, no key action), bottom 22 % (y > 1500) and right 150 px between y 900-1600 = TikTok/Shorts UI (nothing important). Put key action in y 620-1100 and keep faces out of the stamp band.
- **Look:** "TINTA SENTER" of Horror 1-3: dark pass = moonlit navy, lit pass = cream paper woodcut ink, the light map decides what is seen. Code-drawn only (no images). Palette `p.*`. Red only for the beats / memory tint.
- **Performance:** keep a full-res frame ≤ ~2.5 s (5 sub-frames!). Pre-render STATIC detail (trunk rows, ground litter, distant tree lines, houses) ONCE into module-level offscreen canvases cached per pass (`p.mode`) and per layer; drawImage them with parallax; draw only moving details live. Never `ctx.filter = blur` over layers made of thousands of strokes; blur only small fg pieces or pre-blur into the cache. Deterministic: `hash()` seeds, never Math.random.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror6.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror6` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror6 node scripts/bridge-stills.mjs out/horror6/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Contact sheet: `python3 -I scripts/sheet.py out/horror6/<you>_ out/horror6/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.
