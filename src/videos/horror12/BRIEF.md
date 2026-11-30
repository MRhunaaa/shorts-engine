# Horror 12 "Kari Ayam" (Tinta Suluh 09, series "SIAPA YANG BAWA?" EP 3): brief for every agent (QUALITY v2 + report playbook)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror12/`. Composition `Horror12` (1080x1920, 30 fps, 50.95 s = 1529 frames). Narration: Brian (Malay). General engine rules: `src/videos/horror8/BRIEF.md`; playbook: `/home/user/karakter/reports/Strategi viral Tinta Suluh.md`. Last episode for technique: `src/videos/horror11/` (scenesA/B, cast).

## Playbook rules
Frame 0 = strong, MOVING image, subject in y 760-1100 (engine text "HILANG 21 JAM / KARI AYAM?" at y 300-700). New visual idea every 2-3 s (internal `cuts()`), a small reveal every 10-15 s. LOOP: the last shot ends on the SAME composition as hook frame 0 (export a helper from scenesA, like horror11's drawSlippersRock).

## The story (TRUE; do not invent facts on screen)
Source: MalaysiaGazette 1/10/2025 (the daughter Hanisah Saiman's account + Bomba Jasin commander). Chabau, Jasin, Melaka. 30 Sept 2025 ~2 pm Zoiyah Ismail "Mak Yah", 73, went into an oil palm plantation near home to look for vegetables; she went back in to look for a parang she might have left; it got dark and she got lost. Bomba + villagers searched at night (torches). Next morning (~10.45-11.07 am, 1 Oct) she came out of an abandoned building inside the plantation known to villagers as the "office lama", not far from the Bomba operations post. Her daughter said Mak Yah claimed a man and a woman took her to shelter there, invited her to "tidur hotel" and gave her chicken curry (kari ayam). She said she saw torches at night but was afraid to come out, and thought the crowd was a kenduri. Villagers say the area (especially near a pond) is "keras".
NEVER draw the man and woman: no figures, no shadows. The eerie device: the empty abandoned office with two enamel plates and a pot of curry steaming on an old table, a folded mat "like a hotel bed", nobody there; torches outside the broken window.

## Cast (`./cast`)
makcik() (NEW: Mak Yah, elder, tudung, basket; acts walk/search/lost/sit/peek/emerge/stand, dazed), mak() (daughter), kawan()/penduduk() (villagers), penyelamat() (Bomba), sizeFor("elder"/"adult", ...).

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-5.49 · place 5.49-7.91 · kebun 7.91-15.49 · gelap 15.49-17.53 · search 17.53-22.3 · emerge 22.3-29.05 · near 29.05-31.83 · invite 31.83-40.76 · fear 40.76-46.48 · question 46.48-49.35 · end 49.35-50.95.
Cues: jemput kari jasin makYah sawit parang gelap sesat bomba suluh esok bangunan office pusat lelaki perempuan berteduh hotel kari2 nampak takut kenduri siapa komen smash. Walks: kebun (Mak Yah), search. Breath: fear. Heart: question.

## Shot plan
A (scenesA.ts):
- **hook**: dusk inside the abandoned "office lama" in the plantation: frame 0 = CLOSE on an old wooden table with two enamel plates of chicken curry (rice, a drumstick, gravy) and a small pot, STEAM rising (movement), a dusty window behind with palm fronds; at [kari] a slow push-in; at [jemput] a moth lands. Nobody.
- **place**: Jasin kampung at golden hour: wooden houses, a surau, the edge of an oil palm estate, a laterite road, a Bomba sign far away.
- **kebun**: Mak Yah (makcik walk, basket) walks into the oil palm rows picking pucuk paku; at [parang] she turns back into the plantation (search act) looking for the parang (an empty sheath at her waist); afternoon light shafts, fronds, fruit bunches, a drain.
- **gelap**: the light drops fast; she stands lost among identical palm rows (lost act), at [sesat] wide shot: tiny figure, rows in every direction.
- **search**: night: villagers + Bomba with torches in the plantation (walkPhase), beams crossing, a Bomba truck light at the edge, voices calling (no words).
B (scenesB.ts):
- **emerge**: morning mist: the abandoned single-storey "office lama" in the plantation (broken windows, peeling paint, zinc roof with rust, overgrown with creepers, a pond nearby with lotus and still water); at [bangunan] Mak Yah steps out of the doorway (emerge act) into daylight; a villager sees her.
- **near**: pull back / top-down map style: the Bomba operations post (tent, truck) only a short distance from the office lama (crisp labels: PUSAT KAWALAN BOMBA, "OFFICE LAMA").
- **invite**: inside the office lama at night (her account, red/amber tint): an old room made "like a hotel": a folded mattress and a pillow on the floor, a curtain, the table with two plates of kari ayam, steam, a kerosene lamp; Mak Yah sits calm (sit act, dazed 0.6) facing the empty chairs; at [lelaki] and [perempuan] the camera pans to two EMPTY chairs pulled back from the table; at [kari2] close on the curry.
- **fear**: same room, darker: torch beams sweep across the broken window from outside (SAR), Mak Yah peeks from behind the door frame (peek act), breathing; at [kenduri] the sounds/lights outside read like a festive kenduri (warm lights through the window).
- **question**: back to the hook composition: the table, the two plates of curry, steam, slow push-in; ends EXACTLY on hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Oil palm estate (see horror4/horror7 kits): frond-base boots with ferns, fruit bunches, loose fruitlets, harvesting paths, drains, frogs, fireflies, monitor lizard, owl, bats. Abandoned office: cracked plaster, peeling paint, old notice board, broken louvres, cobwebs, a wall calendar from years ago, a dead clock, dust in light shafts, termite trails, creepers through windows, a gecko, a pond with lotus and still water, a rusty drum, an old bicycle.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror12.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror12` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror12 node scripts/bridge-stills.mjs out/horror12/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=H12Cast ... out/horror12/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror12/<you>_ out/horror12/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.





## Who builds what
- **cast agent**: `src/videos/horror12/cast.ts` (replace makcik's TEMPORARY body; keep the signature) + `CastSheet.tsx` (H12Cast, registered).
- **shots A agent**: `src/videos/horror12/scenesA.ts` (SHOTS_A: hook, place, kebun, gelap, search) + exported loop helper for the hook frame 0.
- **shots B agent**: `src/videos/horror12/scenesB.ts` (SHOTS_B: emerge, near, invite, fear, question, end).
