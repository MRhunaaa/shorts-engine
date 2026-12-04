# Horror 17 "Live Terputus" (Tinta Suluh 14): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror17/`, composition `Horror17` (1080x1920, 30 fps, 46.52 s = 1396 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror14/`, `horror15/` and `horror16/` (`scenesA.ts`/`scenesB.ts`: caching, half-frame cuts, the frame straddling a shot boundary drawn by the earlier shot, loop helper, "katanya" amber tint). Phone and screen UI technique: `horror15/scenesA.ts` (dashboard phone app) and `horror15/scenesB.ts` (social post). Night/resort/town: `horror13`.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "LIVE TERPUTUS / 2 HARI HILANG" at y 300-560, then the stamp "DALAM TANDAS AWAM" and "MELAKA · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawLiveHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB` (document the signature at the top).

## The story (TRUE REPORTS: Sinar Harian, MalaysiaGazette, mStar, all 21/6/2026)
- "Boss Ojang", 34, makes paranormal content. On Friday 19 June 2026 at about 9 pm he was doing a live stream at an abandoned resort in Ayer Keroh, Melaka, and the stream cut off suddenly. Friends tried to contact him with no answer.
- Bomba (Ayer Keroh station, 2 engines, 7 men), police and SWCorp searched.
- On 21 June at about 3.03 pm a member of the public found him weak in a public toilet near Skytrex Adventure Melaka, Taman Botanikal Ayer Keroh. EMRS gave first aid and took him to hospital.
- No explanation has been reported. **Do NOT speculate or invent what happened.** He is a real person: respectful, no mocking, no face close-ups that look like a real likeness (simple rig silhouette, cap optional, ring light / phone gimbal).

## NEVER DRAW
No ghosts, creatures, faces in windows or shadows of beings. The horror device is the frozen live-stream screen (comments still scrolling, "LIVE" badge turning grey, "Siaran tamat"), an empty abandoned corridor, the gimbal left on the floor, a flickering fluorescent tube in a public toilet, a toilet cubicle door ajar (nothing inside).

## Cast (`./cast`: horror8 + horror11/12)
Boss Ojang = `kawan` or `penduduk` (adult man, cap, holding a phone on a gimbal: draw the gimbal and phone yourself); friends = `kawan` (act "phone"); Bomba = `penyelamat`; SWCorp workers = `penduduk` in green vests (draw the vest); EMRS medic = `penyelamat` with a white/blue uniform tint; public finder = `penduduk`.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-6.92 · who 6.92-14.09 · cut 14.09-17.01 · calls 17.01-19.71 · search 19.71-22.53 · gone 22.53-25.73 · found 25.73-31.49 · weak 31.49-35.67 · unknown 35.67-40.17 · question 40.17-44.92 · end 44.92-46.52.
Cues: terputus sembilan tandas | ojang paranormal terbiar | skrin gelap terputus2 | hubungi jawapan | bomba swcorp | hilang | jumpa tandas2 skytrex botanikal | lemah kecemasan hospital | berlaku jawapan2 | kalau komen smash.
walkPhase: who (walking through the resort with the gimbal), search. breathPhase: unknown. heartPulse: question. Dissolves at the starts of cut, search, found, unknown, question.

## Shot plan
- **hook**: frame 0 = a phone screen filling the frame in the dark (live stream UI: red "LIVE" badge, viewer count, comments scrolling, the camera image showing a dark abandoned corridor with a torch beam). Movement: comments scroll, the torch beam sways. At [terputus] the image freezes, glitches, and "LIVE" turns grey; at [tandas] cut-in to a buzzing fluorescent tube over a public toilet's sinks, then back.
- **who**: an abandoned resort at night (empty pool with dead leaves, broken chalets, vines, a faded resort signboard without real brand text); Boss Ojang walks with a phone on a gimbal and a small light (walkPhase); comment bubbles float (no readable usernames); at [terbiar] wide on the decayed resort.
- **cut**: close on the phone screen: at [skrin] the image goes black; at [terputus2] "Siaran tamat"; the gimbal lies on the corridor floor (or we only see the dark screen).
- **calls**: friends on their phones (kawan act "phone"), call screens "Memanggil…" with no answer, WhatsApp-style ticks (no brand); at [jawapan] the call ends.
- **search**: day, Bomba engine and men, police, SWCorp workers in green vests searching the resort grounds and drains (walkPhase).
- **gone**: a time-lapse of 2 days (sun/moon over the resort, the empty corridor, notifications piling up on a phone left face-down? No: on his friends' phones).
- **found**: Taman Botanikal Ayer Keroh by day: trees, a Skytrex-style rope course and platform (no logo), a public toilet block; at [jumpa] a member of the public at the toilet door; at [tandas2] inside: a flickering tube, a cubicle, and the man sitting weak on the floor (side view, rig, slumped); at [skytrex] wide of the park.
- **weak**: EMRS medics help him onto a stretcher, an ambulance (no real logos), at [hospital] the ambulance leaves.
- **unknown**: back in the empty abandoned corridor (amber tint, film grain): the frozen live screen hangs in space; question marks? No text; just the frozen frame and dust.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror17`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror17 node scripts/bridge-stills.mjs out/horror17/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤4 rounds); sheet `python3 -I scripts/sheet.py out/horror17/<you>_ out/horror17/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
