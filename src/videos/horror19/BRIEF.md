# Horror 19 "19 Hari" (Tinta Suluh 16): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror19/`, composition `Horror19` (1080x1920, 30 fps, 50.34 s = 1510 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror16/`, `horror17/`, `horror18/` (scenesA/B: offscreen caching, half-frame cuts, the frame straddling a shot boundary drawn by the earlier shot, loop helper, "katanya" amber tint). Jungle, SAR and found-weak technique: `horror8` and `horror16`.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "19 HARI HILANG / "BARU 2 HARI"" at y 300-560, then the stamp "KE MANA 17 HARI?" and "LIMBANG · SARAWAK · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawBorderHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB` (document the signature at the top).

## The story (TRUE REPORTS: Kosmo 9/7/2024, Sinar Harian, BH, HM, Bernama, The Star, FMT, Malay Mail)
- Prebet Muhammad Syafiq Hilmi, 7th Battalion Border Regiment (Rejimen Sempadan), was escorting Op Ukur (a Malaysia–Brunei border survey with JUPEM) in Limbang, Sarawak. On 18 June 2024 at about noon, the group leader noticed he was missing from the rear of the group.
- About 15 agencies searched, including the Royal Brunei Armed Forces (ABDB) in the Brunei sector.
- On 6 July 2024 at 11.29 am the SAR team found him. He still had his equipment and weapon, and was weak from hunger and dehydration.
- He walked out by following the search route's trail markers to a forward base. Seeing the JUPEM tent, his first question was whether they were Brunei soldiers.
- Army Chief Jen Tan Sri Muhammad Hafizuddeain Jantan: to us he was missing 19 days, but he said he had only been missing two days. Asked about a mystical element, he did not rule it out, but said it is hard to prove.
- An inquiry board was set up; its findings are not published. **Never hint at desertion or misconduct. He is a serving soldier: respectful, no face detail beyond the rig; Army uniforms generic (no real insignia text).**

## NEVER DRAW
No ghosts, creatures, figures in the trees or faces in leaves. The device is TIME: a watch or a sun/moon cycle that runs on for us but stays still for him, his boot prints, trail-marker ribbons, the border stone.

## Cast (`./cast`: horror8 + horror11/12)
Soldiers = `penyelamat` with an olive/camouflage tint, or `stanley` for slumped/lying poses; JUPEM surveyors = `kawan` with a theodolite (draw it); Bomba/police/APM = `penyelamat`; Brunei soldiers = `penyelamat` in a different tint. Sizes per the size bible.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-6.47 · who 6.47-11.81 · gone 11.81-16.1 · search 16.1-19.68 · weeks 19.68-21.51 · found 21.51-27.01 · out 27.01-33.65 · chief 33.65-40.38 · mystic 40.38-45.9 · question 45.9-48.74 · end 48.74-50.34.
Cues: sembilan dua | syafiq brunei | tengah tiada | lima askar | minggu | akhirnya lemah senjatanya | tanda soalan brunei3 | panglima dua2 | mistik menolak dibuktikan | tujuh komen smash.
walkPhase: who (patrol), search, out (Syafiq walking along trail markers). breathPhase: mystic. heartPulse: question. Dissolves at the starts of gone, weeks, found, chief, question.

## Shot plan
- **hook**: frame 0 = deep border jungle at dusk, a concrete border survey stone (BM/MAL-BRU style without real text, or simply "SEMPADAN") with a red-white trail ribbon fluttering, mist, a soldier's wristwatch lying in the leaf litter with its second hand ticking (movement); at [dua] the watch hands spin fast forward while the jungle light stays the same.
- **who**: the survey patrol in single file through steep jungle: surveyors with a theodolite tripod and soldiers escorting (walkPhase); at [syafiq] a medium on the last soldier in line (side view, rifle slung, helmet, pack); at [brunei] a map-style insert of the border line between Malaysia and Brunei.
- **gone**: noon, the group stops on a ridge; at [tengah] the leader looks back; at [tiada] the rear of the line is empty, just ferns swaying where he was.
- **search**: SAR camp and teams: radios, tents, a helicopter overhead, ABDB soldiers on the other side of a stream (walkPhase); at [askar] the two teams meet at the border stone.
- **weeks**: time-lapse: day/night flicker over the jungle canopy (sun and moon arcs, rain bursts, mist), ending on a grey morning.
- **found**: SAR soldiers find him sitting against a buttress root, weak (stanley slump, weak 0.8), rifle and pack beside him; at [senjatanya] close on the rifle and pack intact.
- **out**: (his account, katanya tint) Syafiq walking along red-white trail markers tied on trees (walkPhase); at [soalan] he sees a JUPEM tent and soldiers at a forward base; a beat of him stopping uncertainly.
- **chief**: a press briefing room: a podium with a generic Army emblem (no real insignia), microphones, flags; the Army Chief at the podium (side view, rig, beret); at [dua2] cut to a split-screen: a watch showing 19 days vs 2 days (simple numerals on two dials).
- **mystic**: amber "katanya" tint: the empty jungle path with the trail ribbon, mist moving, the watch in the leaves; slow push-in; breathPhase.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror19`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror19 node scripts/bridge-stills.mjs out/horror19/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds); sheet `python3 -I scripts/sheet.py out/horror19/<you>_ out/horror19/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
