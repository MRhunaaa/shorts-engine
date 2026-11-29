# Horror 09 "Laung Azan" (Tinta Suluh 06): brief for every agent (QUALITY v2 + analytics rules)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror9/`. Composition `Horror9` (1080x1920, 30 fps, 46.54 s = 1396 frames). Narration: Brian (Malay). Same engine as Horror8 (read `src/videos/horror8/BRIEF.md` for the general rules; this file overrides the story, shots and kit).

## Analytics rules (proved: same story re-cut with them went from 9 to 1,275 views)
Voice from 0 s, no title card, frame 0 = strong readable image with the subject in y 760-1100 (engine shows big text "50 PELAJAR / HISTERIA" at y 300-700 during the hook), a new visual idea every 2-3 s (use internal `cuts()`), ends on a question (engine end card).

## The story (TRUE, Kosmo! 2/2/2026; do not invent facts on screen)
Jeli, Kelantan, early Feb 2026: at a boarding school, about 50 students were reportedly struck by hysteria in the early morning after a night programme reading surah Yasin. A mother (her child was NOT involved) said her child heard screaming and wailing; it was chaotic and students phoned their parents. A school ustaz called the azan to calm things; she was told some affected students suddenly became angry and vomited. That night they had to sleep in the surau instead of going home; the school told parents not to worry. Earlier cases (same article): Nilai 2019 (20 girls, morning assembly), Kepala Batas 2022 (25 girls), Batu Kikir 2024 (165 boarding students sent on 5 days' leave), Pengkalan Hulu 2025 (25 girls + 12 boys).
CARE (minors): no faces of affected students in distress, no names, nothing graphic. Show hysteria ONLY as silhouettes/shadows behind curtains and frosted glass, friends holding a shaking shoulder from behind, a dropped rehal, a tudung on the floor, a swinging fan. Never a creature/ghost. Calm, respectful, documentary.

## Cast (fixed, reuse horror7 RIG v4 cast via `./cast`)
kakak() = female student (tudung + baju kurung; act stand/listen/phone/pray), adik(helmet "none") = male student, ustaz() (act azan = hands at ears, head up; walks with walkPhase), orang() = warden/teacher, mak() = the mother at home on the phone (act worry). Sizes via sizeFor("teen"/"adult", ...). Postures: SidePose.posture "seiza"/"cross"/"lie" for reading Yasin / sleeping on mats.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-5.53 · place 5.53-9.1 · yasin 9.1-13.79 · noise 13.79-16.29 · scream 16.29-18.98 · phones 18.98-22.7 · azan 22.7-26.85 · angry 26.85-31.13 · surau 31.13-34.31 · history 34.31-41.9 · question 41.9-44.94 · end 44.94-46.54 (black; engine card).
Cues: asrama yasinHook jeli malam surahYasin awal bising menjerit meraung telefon ustaz azan tenang ibu marah muntah surau nilai kepalaBatas batuKikir pengkalanHulu bukan kau komen smash. Walk: azan shot (ustaz). Breath: scream..phones. Heart: question. Crickets: hook/place, surau, question.

## Shot plan
A (scenesA.ts):
- **hook**: night, the long girls' dormitory corridor of a Malaysian boarding school (asrama): rows of double-decker iron bunk beds with mosquito nets, lockers with name cards (blank), towels hanging, a dark doorway at the end, one fluorescent tube flickering slowly (eased, no strobe). Frame 0: CLOSE on an open Yasin book on a wooden rehal on a prayer mat in the foreground (y 760-1100), the corridor behind. At [asrama] the far tube dims; at [yasinHook] a page turns by itself in a draught from the window (curtain moves).
- **place**: establishing: Jeli at night: the school block (2-storey asrama with corridors, louvre windows, lit surau with a small dome, flag pole, field with goal posts, hills of Jeli behind, rubber trees, mist), crescent moon.
- **yasin**: inside the surau: rows of students in seiza on mats reading Yasin on rehals (backs/side views, girls in white telekung on one side behind a curtain divider, boys in songkok on the other), the ustaz at the front, ceiling fans turning, wall clock, Quran shelf, a lamp; calm warm SURAU light.
- **noise**: early morning, the dorm corridor: at [bising] lights come on one by one down the corridor (4 switches synced: CUE("bising") - 0.6 + k*0.45), doors opening, silhouettes sitting up in bunks.
- **scream**: [menjerit] a curtain/frosted glass panel with a thrashing silhouette shadow behind it, friends' shadows holding her; [meraung] cut: a fallen rehal and a tudung on the floor, a fan swinging; breathing (breathPhase).
- **phones**: dark dorm, many students on bunks calling home (kakak act phone), phone glows (PHONE light) on hands and tudungs, close on hands dialling ("MAK" calling on a crisp screen).
B (scenesB.ts):
- **azan**: the ustaz walks down the corridor (walkPhase, foot-locked), stops at [azan] and calls the azan (act azan: hands at ears, head up), students sitting along the wall with heads bowed, a warden; [tenang] the light warms slightly.
- **angry**: [ibu] cut to a mother at home at night on the phone (mak act worry, phone glow, kampung kitchen/living room details); [marah] back to the dorm: a shadow on the wall jerks, two teachers hold a student from behind (silhouettes, no face), [muntah] a plastic basin and a towel, a teacher kneeling with a cup of water (no graphic detail).
- **surau**: students sleeping on mats in the surau in rows (posture lie, blankets, telekung), the ustaz sitting awake reading by a small lamp, fans, moths, the night outside the door; calm.
- **history**: a big hand-drawn paper map of Peninsular Malaysia (ink style, accurate outline, state borders faint) under a desk lamp: pins with red thread drop in at [nilai] (Negeri Sembilan), [kepalaBatas] (Penang, north-west), [batuKikir] (Negeri Sembilan, near Kuala Pilah), [pengkalanHulu] (Perak, north near the Thai border), and Jeli (Kelantan, north-east) already pinned; camera eases across; [bukan] pull back to all pins connected by thread. Place pins geographically right.
- **question**: the empty dorm corridor at night again, a mosquito net moving on one bunk, the Yasin book closed on the rehal; slow push-in; [smash] → end.
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Asrama kit: iron double-decker bunks with ladders, mosquito nets, foam mattresses, pillows, folded blankets, lockers with padlocks, pails with toiletries, toothbrush cups, towels and telekung on lines, school uniforms on hangers, shoes in racks, wall fan, ceiling fan, fluorescent tubes with moths, cicak lizards on the wall, notice board with duty rosters (blurred text), louvre windows with curtains, corridor railings, a clock, fire extinguisher, water dispenser, rubbish bin, flip-flops by the door. Surau kit: mats (sejadah) in rows, rehals, Qurans, Yasin booklets, telekung, songkok, tasbih, mimbar, a curtain divider, carpet pattern, wall clock, calligraphy frame, fans, lamp, slippers outside the door. School kit: flag pole, field, goal posts, covered walkways, bicycles, water tank, guard house, street lamp with moths, hills and rubber trees beyond.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror9.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror9` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror9 node scripts/bridge-stills.mjs out/horror9/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=H7Cast ... out/horror9/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror9/<you>_ out/horror9/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.


## Who builds what
- **shots A agent**: `src/videos/horror9/scenesA.ts` (SHOTS_A: hook, place, yasin, noise, scream, phones).
- **shots B agent**: `src/videos/horror9/scenesB.ts` (SHOTS_B: azan, angry, surau, history, question, end).
Cast QA reference: `out/horror7/cast_*.jpg` (the cast is unchanged from horror7).
