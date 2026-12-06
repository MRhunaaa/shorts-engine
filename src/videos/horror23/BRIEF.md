# Horror 23 "Vila Nabila" (Tinta Suluh 20): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror23/`, composition `Horror23` (1080x1920, 30 fps, 42.6 s = 1278 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror21/` and `horror22/` (scenesA/B: offscreen caching per pass, `chain()` and half-frame cuts, the frame straddling a shot boundary drawn by the earlier shot, loop helper, amber "katanya" tint). Night building / abandoned interior technique: `horror17/scenesB.ts` (public toilet), `horror20/` (clinic), `horror17/scenesA.ts` (abandoned resort).

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "23 REMAJA HILANG / DI VILA BERHANTU?" at y 300-560 (0-2.8 s), then the stamp "BENARKAH?" at y 430 and "JOHOR BAHRU · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawVillaHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB` (document the signature at the top).

## The story (TRUE REPORTS: The Star 18-20/11/2013 x4, Malay Mail 18-19/11/2013 x3, Utusan 2020, BH)
- November 2013, Johor Bahru. A claim went viral on social media (Twitter/Facebook) that 23 teenagers went missing after entering Villa Nabila, an abandoned, ruined hillside mansion said to be haunted.
- Police, a K9 unit and Bomba searched the same night.
- Police said the viral claim was untrue: only ONE missing report existed, for a 16-year-old boy who friends said was seen going into the villa.
- The next day he was found at a friend's house in Bandar Dato Onn. He had simply slept there and, he said, forgot to tell his mother.
- Crowds kept visiting the ruins anyway (throngs of visitors, phones, torches). The story later inspired a horror film.
- **The boy is a minor: never named, no face detail (simple rig, side view), never shown in distress. He is safe and fine; the tone of that beat is relief and a small smile.**

## NEVER DRAW
No ghost, no figure in a window, no face, no silhouette that isn't a real person in the story. The only "horror" is the ruin itself (dark doorways, graffiti-free bare walls: do NOT write real graffiti text), the viral rumour, and absence. The twist is mundane: a sleeping teen.

## Cast (`./cast`: horror8 + horror11/12)
Police = `penyelamat` with a navy tint + cap (act "torch"/"radio"/"point"); Bomba = `penyelamat` (orange); the K9 dog = draw your own side-view dog (Malinois/German shepherd shape, harness, handler leash); the teen = `kawan` (young, slim, plain T-shirt, shorts) seated/lying asleep under a blanket; the friend's family house = a JB terrace house (link house) interior or porch; crowds = `kawan`/`penduduk` with phone torches; the mother = `mak` (only as a phone screen notification "Mak" or seen from behind; no distress close-up).

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-3.29 · viral 3.29-9.01 · police 9.01-13.99 · nobody 13.99-17.62 · one 17.62-23.54 · found 23.54-26.72 · sleep 26.72-30.67 · crowd 30.67-34.94 · film 34.94-38.12 · question 38.12-41.0 · end 41.0-42.6.
Cues: hilang vila berhantu | tular rumah negara | polis anjing bomba | polis2 tiada | satu2 remaja2 masuk | ditemui kawannya | tidur terlupa emak | datang runtuhan | filem | berani komen smash.
walkPhase: police (search line), crowd (visitors walking up the hill). breathPhase: one. heartPulse: question. Dissolves at the starts of viral, police, found, crowd, question.

## Shot plan
- **hook**: frame 0 = night, the ruined two-storey mansion on a hill above JB (roofless in parts, empty window holes, a broad stair, overgrown with creepers and lalang, tall trees, city glow and a faint Danga Bay / Straits horizon behind), mist, moths in a single sodium lamp at the gate; movement: creepers and lalang swaying, mist, a loose zinc sheet ticking. A torch beam sweeps across the facade from off-screen. At [vila] slow push-in on the black doorway; at [berhantu] the lamp flickers once.
- **viral**: a phone screen close-up (hands, `phoneHands`): a generic social feed (no real brand, no readable usernames) with a post "23 REMAJA HILANG DI VILA NABILA??" and counters/shares climbing, notifications stacking (pings); at [rumah] cut to the villa by day in the post's photo; at [negara] a map of Malaysia lighting up with share dots.
- **police**: night, the villa grounds: police with torches in a line (walkPhase), a K9 dog sniffing into the doorway with its handler, a Bomba truck with lights at the gate; at [anjing] close on the dog; at [bomba] wide: beams crossing in the ruin.
- **nobody**: a police officer (side view, at a small desk or a roadside briefing) with a radio; at [polis2] a clean graphic: "23" crossed out, turning to "1"; at [tiada] the empty ruin interior, beams finding nothing (no figure).
- **one**: a simple police-report insert (a form on a clipboard, no real letterhead, text "LAPORAN ORANG HILANG · LELAKI · 16 TAHUN"), then friends' memory: the villa's gate at dusk, a lone teen walking toward it seen from far behind (small, faceless), breathPhase; at [masuk] he disappears into the dark gateway (just walks in).
- **found**: morning, a JB terrace house street (link houses, motorbikes, a cat, a car porch, potted plants, sun); at [kawannya] the door opens and police/family at the gate, relief.
- **sleep**: inside the friend's house: the teen asleep on a mattress on the floor with a blanket, a fan turning, a phone face-down on the floor buzzing with missed calls from "Mak" (no other text); at [terlupa] he wakes, sits up, rubs his head (side view); at [emak] small sheepish beat.
- **crowd**: night, crowds of visitors walking up the hill path to the ruins with phone torches (walkPhase), taking photos (flashes), cars parked along the road; at [runtuhan] the crowd fills the courtyard, the ruin lit by dozens of phone lights.
- **film**: a cinema: dark rows of seats, the projector beam with dust, the screen showing the villa silhouette (abstract, no real poster or title); at [filem] the beam flickers.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Ruin: cracked render, exposed brick, rusted window grilles, broken tiles, roots through the stairs, creepers, ferns in cracks, puddles, fallen roof beams, zinc sheets, bats, moths, fireflies, a stray cat, an old mattress spring (no trash text). JB: link houses, gates, Kancil/Myvi-like cars (generic), motorbikes, Astro-like dish (generic), clothes on a line, potted bougainvillea, street lamps, a mamak sign far (no brand). Police: Proton-like patrol car (generic, blue-white stripes, no text except "POLIS"), torches, radios, tape.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror23`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror23 node scripts/bridge-stills.mjs out/horror23/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds; another agent shares the CPU); sheet `python3 -I scripts/sheet.py out/horror23/<you>_ out/horror23/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
