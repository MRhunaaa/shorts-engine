# Horror 15 "Tempahan Tengah Malam" (Tinta Suluh 12): brief for every agent (QUALITY v2 + analytics rules)

Project root: `/home/user/karakter/shorts-engine`. Video folder: `src/videos/horror15/`. Composition `Horror15` (1080x1920, 30 fps, 44.09 s = 1323 frames). Narration: Brian (Malay). General engine rules: `src/videos/horror8/BRIEF.md`. Latest technique (loop helper, hook frame, typography, caching, sub-frame-safe cuts): `src/videos/horror14/scenesA.ts` / `scenesB.ts` (read both first). A car exists in `../horror8/cast` (`kereta`, side view) and phone hands (`phoneHands`); the night-road and town technique is in `../horror13/scenesA.ts`.

## Analytics rules (these decide views)
- Frame 0 = strong, MOVING image, subject in y 760-1100 (the engine draws hook text "DESTINASI: / KUBUR" at y 300-600, then the stamp "SIAPA PENUMPANGNYA?", and "KUCHING · KISAH PEMANDU E-HAILING" at y 660).
- A new visual idea every 2-3 s (camera moves / cut-ins inside a shot), a small reveal every 10-15 s.
- LOOP: the `question` shot ends on the SAME composition as hook frame 0. Export the hook-frame helper from scenesA (`drawHookPhone(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`), like horror14's `drawBrogaRidge`.
- Hard cut (no dissolve) from turn → empty: the empty seat is the shock. Dissolves only at the starts of driver, cemetery, scent, viral.

## The story (a TRUE REPORT of one man's TESTIMONY; never present it as fact)
Harian Metro, mStar (4/5/2023), theSun, Yahoo, SAYS: Ahsan Ismail, 37, an e-hailing driver in Kuching, says that around midnight on 2 May 2023 he got a job: pick-up at the roundabout of the Sarawak Heart Centre (Pusat Jantung, Kota Samarahan), drop-off at the Pending Muslim cemetery (Kampung Bintawa). A woman in a dark baju kurung and tudung got into the back seat and did not speak. He thought she had fallen asleep. When they arrived and he turned around, the back seat was empty. Old RM1 and RM2 notes and 5-sen coins were left on the seat. He said there was a sweet fragrance in the car. He posted photos on social media (later deleted); many believed it, many doubted it. Do NOT show the app brand (no Grab etc.: a generic e-hailing app, invented neutral name or none).

## NEVER DRAW (hard rule)
No woman, no passenger, no silhouette, no face in the mirror, no ghost, no hand, no reflection of a person. The woman exists ONLY as: the job request on the phone (pick-up pin, drop-off pin with a cemetery icon), the rear door closing on its own weight seen from outside at a distance (door already closing, nobody visible: use a dark car interior), the back seat's indented cushion and a seat belt not fastened, the rear-view mirror showing only the dark empty back seat, the old money on the seat, a faint warm haze for the fragrance. When the narration says "Seorang wanita naik. Baju kurung gelap, bertudung", show the car at the kerb from the front at night, the rear door shutting, and a close on the driver's eyes looking at the rear-view mirror that is blurred/turned away (we never see her).

## Cast (`./cast`: everything from horror8 + horror11/12)
- Driver Ahsan: build a seated pose with the rig (see `../shared/rig4` SidePose; `makcik` act "sit" or `stanley` show how to sit), hands on the steering wheel, side view or 3/4 over-the-shoulder silhouette; adult size bible. He wears a cap or plain shirt; no app-branded clothes.
- `kereta(c, p, x, y, L, fill, { t, dir, headlight, door, dusty })` for the car seen from outside; `phoneHands(c, p, cx, cy, s, { t, screen, ... })` for hands holding a phone (you may draw your own app screen in your own file).

## Timeline (ALWAYS CUE()/SHOT_RANGE(), never type times)
hook 0-4.98 · woman 4.98-10.15 · driver 10.15-15.45 · cemetery 15.45-19.43 · turn 19.43-22.57 · empty 22.57-24.4 · money 24.4-29.8 · scent 29.8-32.65 · viral 32.65-37.82 · question 37.82-42.49 · end 42.49-44.09.
Cues: tempahan jantung kubur | wanita baju bertudung langsung | cerita ahsan tertidur | kereta pending sunyi gelap | sampai toleh | kosong | duit satu2 dua syiling | wangi | gambar percaya ragu | kalau ambil2 komen smash.
breathPhase: turn + empty (the driver holding his breath). heartPulse: question. No walks. Crickets on from cemetery to scent.

## Shot plan
A (`scenesA.ts`, SHOTS_A):
- **hook**: frame 0 = a phone mounted on a car dashboard at night (inside the car, close), the e-hailing job request on screen: "AMBIL: Bulatan Pusat Jantung" / "HANTAR: Tanah Perkuburan" with a map line and a cemetery pin; the screen pulses (movement), rain-free windscreen with city lights bokeh moving; at [tempahan] the request rings in (glow pulse); at [kubur] the camera pushes in on the drop-off pin.
- **woman**: outside, night, the heart-centre roundabout (a big modern hospital building with lit windows, a roundabout with palms and a sign "PUSAT JANTUNG"), the car pulls up at the kerb under a sodium lamp; at [wanita] the rear door shuts (nobody visible; dark interior); at [baju] close on the driver's eyes in the rear-view mirror; at [langsung] the car drives off, the hospital receding.
- **driver**: inside, over the driver's shoulder (silhouette, 3/4 back view), dark highway through Kuching at night (street lamps sweep across the cabin rhythmically: movement), the empty-looking dark back seat; at [ahsan] side view of Ahsan driving (seated rig), at [tertidur] the mirror shows only darkness in the back.
- **cemetery**: the car turns off the road into the Pending cemetery lane: low white Muslim gravestones (nisan) in rows, frangipani (kemboja) trees, a gate with an arch (generic, no text) and a single lamp, mist low on the ground, crickets; at [sunyi] the engine idles, at [gelap] the headlights fall on the gravestones.
B (`scenesB.ts`, SHOTS_B):
- **turn**: inside the stopped car, close on the driver: he slowly turns his head toward the back (side view, eased), breathPhase; seat creak.
- **empty**: HARD CUT, the back seat from the driver's view: empty, a dent in the cushion, the seat belt hanging, the dome light flickering on (movement), mist outside the rear window with gravestones.
- **money**: close top-down on the back seat: old RM1 and RM2 notes (old-design colours: RM1 blue, RM2 purple; NO real portraits: simple abstract patterns) and 5-sen coins; at [satu2] / [dua] / [syiling] each item is lit in turn by the phone torch.
- **scent**: the cabin from the front, a faint warm haze drifting through the dome light, kemboja flowers outside the window, a single frangipani petal on the dashboard; slow drift.
- **viral**: the driver at home (or in the parked car by day) holding his phone: a social-media post with photos of the seat and the money; reaction counters climbing; comment bubbles (no readable usernames) splitting "PERCAYA" vs "RAGU"; at [ragu] the post greys out (deleted).
- **question**: back to the hook composition (import from scenesA): the dashboard phone with the job request; ends EXACTLY on hook frame 0 (loop).
- **end**: black.

## Kit (80+ living details per shot, 3 depths, haze)
Car interior: dashboard vents, odometer glow, hanging air-freshener tree, tissue box, phone mount, rosary-free plain keychain, seat stitching, rear-view mirror, sun visor, a parking ticket, coins in the console, rain-free windscreen with dust and reflections, wiper resting. Night city: sodium lamps, traffic lights, a mamak stall far away, motorbikes passing, moths, distant hospital windows. Cemetery: nisan pairs (head and foot) in rows, frangipani with white-yellow flowers, low hedges, mist, crickets, fireflies, a bat, a lone lamp, wet grass.

## Rules for parallel work
- Edit ONLY your own file (scenesA.ts or scenesB.ts). Do not touch types.ts, kit.ts, cast.ts, Horror15.tsx, timeline.json, words.ts, scenes.ts, index.tsx or the other agent's file. Need a helper? Write it in your own file. B imports the loop helper from `./scenesA` via namespace import with a fallback.
- Typecheck: `cd /home/user/karakter/shorts-engine && npx tsc --noEmit 2>&1 | grep horror15`.
- QA stills: `cd /home/user/karakter/shorts-engine && BROWSER=/opt/pw-browsers/chromium COMP=Horror15 node scripts/bridge-stills.mjs out/horror15/<you>_ "f1,f2,f3" 0.5` (frame = seconds × 30; ≤ 6 frames per call). **A full render of another video is running on the same CPU: keep stills few (≤ 4 rounds of ≤ 6), expect them to be slower.** Contact sheet: `python3 -I scripts/sheet.py out/horror15/<you>_ out/horror15/<you>_sheet.jpg`. LOOK at your stills and fix: sizes, text-zone overlap (labels y 200-430 left, captions y 1110-1460 centre, beat stamps around y 470), stray lines, empty areas, anything that could read as a person/ghost in the car.
- Put in-shot hard cuts on half-frame boundaries (see horror14 scenesB) so the sub-frame motion blur doesn't double-expose the cue frame.
- Never run a full render. Never kill node/chrome processes you didn't start.
- Final report (short): what you built, detail list per shot, cue sync, sheet path, s/still, known issues.

## Who builds what
- **shots A agent**: `scenesA.ts` (SHOTS_A: hook, woman, driver, cemetery) + exported loop helper.
- **shots B agent**: `scenesB.ts` (SHOTS_B: turn, empty, money, scent, viral, question, end).
