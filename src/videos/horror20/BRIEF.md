# Horror 20 "Klinik Ditutup" (Tinta Suluh 17): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror20/`, composition `Horror20` (1080x1920, 30 fps, 45.7 s = 1371 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror16/`, `horror17/`, `horror18/` (scenesA/B: offscreen caching, half-frame cuts, boundary frames, loop helper, amber tint). Interiors and fluorescent technique: `horror17/scenesB.ts` (public toilet) and `horror14/scenesB.ts` (hospital ward).

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "KLINIK DITUTUP / "GANGGUAN"" at y 300-560, then the stamp "KATA JURURAWAT" and "HULU SELANGOR · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawClinicHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`.

## The story (TRUE REPORTS: Sinar Harian 7-8/5/2019, Harian Metro, mStar, The Rakyat Post, CodeBlue, official PDT Hulu Selangor portal)
- Klinik Desa Gesir Tengah (a small single-storey government village clinic), Hulu Bernam, Hulu Selangor, was temporarily closed in early 2019.
- Reports said the community nurses were traumatised and afraid to work there even by day. They claimed to have seen a black figure and an old woman, and said it had been happening since 2007. Rice grains were found scattered inside the clinic most mornings.
- Patients were moved to Klinik Kesihatan Sungai Selisek, under 5 km away. The Selangor Health Director, Datuk Dr Khalid Ibrahim, took the matter to the Health Ministry (KKM).
- Workers at the motorcycle workshop next door said they experienced nothing.
- A few months later the clinic reopened.
- **Every apparition detail is a claim (dilaporkan/didakwa). Do not name the nurses. No children.**

## NEVER DRAW
No black figure, no old woman, no silhouette, face or ghost. The devices: the locked clinic door with a closure notice (text: "DITUTUP SEMENTARA", no real letterhead), empty waiting chairs, a flickering tube, an examination bed with a paper sheet that stirs, rice grains scattered on the floor tiles in the morning light, a nurse's cap or name tag left on a desk (no readable name), a dark doorway with nothing in it.

## Cast (`./cast`: horror8 + horror11/12)
Nurses = female rig (see how horror11/horror12 draw `mak` and `makcik` with tudung): white/blue nurse uniform with tudung, never faces in close-up; workshop mechanics = `kawan`/`penduduk` in overalls; Health Director = `keluarga` bapa or `kawan` in a suit at a desk; patients = `penduduk`.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-4.55 · nurses 4.55-10.18 · figures 10.18-14.24 · since 14.24-17.75 · rice 17.75-22.09 · moved 22.09-26.37 · ministry 26.37-31.65 · workshop 31.65-35.76 · reopen 35.76-39.43 · question 39.43-44.1 · end 44.1-45.7.
Cues: ditutup gangguan | trauma siang | lembaga wanita | sejak | beras | pesakit lima | jabatan kementerian | bengkel tiada | semula | sanggup komen smash.
No walks. breathPhase: figures (a nurse alone in the corridor, afraid). heartPulse: question. Dissolves at the starts of nurses, since, moved, workshop, question.

## Shot plan
- **hook**: frame 0 = night outside the small village clinic (single storey, green roof, "KLINIK DESA" sign without real logo), the glass door with "DITUTUP SEMENTARA" notice, a flickering tube inside lighting empty waiting chairs, moths, a stray cat; movement: flicker, moths, leaves. At [ditutup] a padlock clicks on the gate; at [gangguan] the flicker stutters.
- **nurses**: daytime inside: two nurses (tudung, uniform) working at the counter, then at [trauma] one stops and looks down the corridor; at [siang] bright daylight through the louvres, yet they stand close together.
- **figures**: the corridor (amber "dakwaan" tint): the end of the corridor is a dark doorway, nothing in it; at [lembaga] the dark doorway seems deeper; at [wanita] an empty rocking/plastic chair in the doorway light (empty). A nurse breathes (breathPhase).
- **since**: an old wall calendar flipping from 2007 to 2019 (time device), dust in sun shafts.
- **rice**: morning: the nurse unlocks the door; at [beras] close on rice grains scattered on the floor tiles in a sun shaft; she kneels.
- **moved**: patients walking to/arriving at another, bigger clinic (Klinik Kesihatan, no real logo); a road sign "SUNGAI SELISEK" and a distance marker "< 5 KM".
- **ministry**: an office: a letter on a desk ("KKM" text acceptable, no real letterhead), a suited official at a desk (side view), a stamp on the letter.
- **workshop**: next door, a motorcycle workshop in daylight: two mechanics fixing a kapcai, radio on, laughing; at [tiada] one shrugs.
- **reopen**: the clinic gate opens, the notice is removed, patients at the counter, daylight.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror20`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror20 node scripts/bridge-stills.mjs out/horror20/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds); sheet `python3 -I scripts/sheet.py out/horror20/<you>_ out/horror20/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
