# Horror 13 "Ketukan Misteri" (Tinta Suluh 10): brief for every agent (QUALITY v2 + report playbook)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror13/`. Composition `Horror13` (1080x1920, 30 fps, 56.49 s = 1695 frames). Narration: Brian (Malay). General engine rules: `src/videos/horror8/BRIEF.md`; playbook: `/home/user/karakter/reports/Strategi viral Tinta Suluh.md`. Technique reference: `src/videos/horror11/`.

## Playbook rules
Frame 0 = strong, MOVING image, subject in y 760-1100 (engine text "12:27 PAGI / PINTU DIKETUK" at y 300-700). New visual idea every 2-3 s, small reveal every 10-15 s. LOOP: the last shot ends on the SAME composition as hook frame 0 (export a helper from scenesA).

## The story (TRUE; do not invent facts on screen)
Sources: mStar 18/8/2026, Lobak Merah (BH) 18/8/2026, Harian Metro 19/8/2026, Kosmo 19-20/8/2026, MalaysiaGazette 4/11/2026, Utusan/BH/RTM Nov 2026. Aug 2026: residents of several housing estates around Langgar, Alor Setar, Kedah (Taman Vistana, Taman Amira, Taman Awana, Taman Lelasari, Pekan Langgar) reported loud knocks on doors, windows and gates at night with nobody visible. A CCTV clip shared on Threads: a knock clearly heard at 12.27 am, nobody in front of the house. Viral chain messages claimed it was mystical and told people not to open their doors. Police (Kota Setar district chief ACP Syed Basri Syed Ali): no official reports yet, investigating, advised residents to lock doors and gates and NOT open them if they don't know who is outside, and increased patrols. It spread to Mergong. Late Oct 2026: Jerantut, Pahang: from ~1.30 am on 29 Oct, at least 20 houses in Kampung Sajang (Simpang Tebing Tinggi) and Perias claimed knocks by unknown individuals; police (Supt Nor Azman Yusof) investigating, patrols increased, urged no speculation. Unsolved.
NEVER draw the knocker: no figure, no shadow, no hand, no creature. Fear by absence: the empty porch on CCTV, the door shaking, a gate rattling, a doorknob moving slightly, dust falling from the frame on each knock.

## Cast (`./cast`)
penduduk()/kawan() (residents), mak() (women in tudung), kanak() (children asleep), polis() (police patrol, torch), phoneHands() (residents sharing the clip, chat messages), sizeFor.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-7.24 · place 7.24-9.32 · taman 9.32-16.79 · cctv 16.79-22.25 · mesej 22.25-25.65 · polis 25.65-34.67 · mergong 34.67-37.38 · jerantut 37.38-45.09 · unknown 45.09-50.53 · question 50.53-54.89 · end 54.89-56.49.
Cues: pintuHook cctvHook sesiapa langgar taman ketukan pintuB tingkap video bunyi kosong mesej jangan polis rasmi rondaan pesan luar mergong jerantut satuSetengah duaPuluh diketuk siasat mengetuk kalau buka komen smash. Knock SFX land at: pintuHook-0.25 (3 knocks), ketukan, tingkap, bunyi, diketuk-0.2, kalau+2.2: sync door shakes/dust to these. Walk: jerantut (residents). Breath: hook.

## Shot plan
A (scenesA.ts):
- **hook**: night, inside a terrace house in Alor Setar: frame 0 = CLOSE on the inside of the front door (grille + wooden door, a key in the lock, slippers on a mat, a calendar), lit by a weak porch light leaking under the door; at the knock times the door shakes, dust falls, the grille rattles (movement); at [cctvHook] cut to a CCTV-style screen (night-vision grey, timestamp 12:27 crisp) of the empty porch + gate; [sesiapa] hold on emptiness.
- **place**: Langgar / Alor Setar at night: paddy fields under moonlight around a housing estate (terrace houses, street lights, the Alor Setar tower far on the horizon), a mosque dome.
- **taman**: night street montage across estates (signboards TAMAN VISTANA, TAMAN AMIRA, TAMAN AWANA, TAMAN LELASARI crisp), lights switching on in one house after another on each knock, a window shaking at [tingkap].
- **cctv**: phoneHands with the viral CCTV clip on screen (porch, timestamp 12:27, nobody), a play bar, likes/shares climbing; at [kosong] cut to the actual empty porch, swinging gate.
B (scenesB.ts):
- **mesej**: phoneHands with a WhatsApp-like chain message bubble "JANGAN BUKA PINTU..." (crisp Malay text), many notifications.
- **polis**: police patrol car with blue lights cruising the estate at night (polis with torch), a police officer advising residents at a gate (no names needed on screen), at [pesan] close on a locked grille + padlock.
- **mergong**: a map-style cut of Kedah: Langgar → Mergong pins (crisp labels), the "spread".
- **jerantut**: Pahang kampung at 1.30 am (wooden kampung houses, Kampung Sajang / Perias signs), residents stepping out with torches after knocks (walkPhase), at [duaPuluh] a top-down map with 20 house icons lighting up one by one.
- **unknown**: a police notebook / case board with "PUNCA: ?" and photos of empty porches; at [mengetuk] back to a door: one final soft knock.
- **question**: back to the hook composition: the inside of the front door, porch light under the door, ends EXACTLY on hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Kedah terrace houses: grilles, porch lights with moths, car porches with motorbikes and a Myvi, potted plants, shoe racks, gates with padlocks, Astro dishes, water tanks, wires, street lights, drains, stray cats, dogs barking far, paddy fields, irrigation canals, egrets asleep, frogs. Interior: sofa, TV glow, wall clock, family photos, Quran shelf, prayer mat, ceiling fan, mosquito coil smoke. Kampung (Jerantut): wooden stilt houses, rubber trees, a surau, oil lamps, banana trees, roosters.

## Rules for parallel work
- Edit ONLY your own files (named in your task). Do not touch types.ts, kit.ts, Horror13.tsx, timeline.json, words.ts, scenes.ts, index.tsx or other agents' files. Need a helper? Write it in your own file.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror13` (other folders may have unrelated errors).
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror13 node scripts/bridge-stills.mjs out/horror13/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call; 4 agents share 4 CPU threads, so be frugal). Cast sheet: `COMP=(no cast sheet) ... out/horror13/cast_ "0" 1`. Contact sheet: `python3 -I scripts/sheet.py out/horror13/<you>_ out/horror13/<you>_sheet.jpg`. LOOK at your stills (Read the jpg) on the cue frames and fix: sizes, text-zone overlap, stray lines, empty areas, anything odd. 2 QA rounds (usage limits). Measure the render time per still and report it.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, the detail list per shot, cue sync done, sheet path, s/still measured, known issues.





## Who builds what
- **shots A agent**: `src/videos/horror13/scenesA.ts` (SHOTS_A: hook, place, taman, cctv) + exported loop helper for the hook frame 0.
- **shots B agent**: `src/videos/horror13/scenesB.ts` (SHOTS_B: mesej, polis, mergong, jerantut, unknown, question, end).
