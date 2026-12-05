# Horror 22 "Wanita Cantik" (Tinta Suluh 19, SIAPA YANG BAWA? EP 7): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror22/`, composition `Horror22` (1080x1920, 30 fps, 45.04 s = 1351 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror16/` … `horror20/` (scenesA/B: offscreen caching, half-frame cuts, frame straddling a boundary drawn by the earlier shot, loop helper, `chain()` in horror19, katanya amber tint). Kampung/forest/search/weak technique: `horror16`, `horror18`.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "IKUT WANITA / "CANTIK"?" at y 300-560, then the stamp "SIAPA YANG BAWA?" and "LIMBANG · SARAWAK · KISAH BENAR" at y 660. New visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawDurianHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`.

## The story (TRUE REPORTS: RTM ×2, TV Sarawak, Borneo Post, Utusan Sarawak, DayakDaily, Dec 2025)
- Renggi Minggat, 70, of Kampung Merasam Darat, Limbang, Sarawak, left for his durian orchard at about 7.30 am on Saturday 6 Dec 2025 and did not come home.
- Family and villagers searched first; the next day Bomba, police and APM joined.
- At about 3.30 pm on Sunday 7 Dec, villagers found him weak in a roadside hut. He had made his own way out to the main road, not far from where he vanished, and was taken to Hospital Limbang for checks.
- The Limbang district police chief, Supt Parum Niot, said Renggi claimed a "beautiful woman" accompanied him while he was cutting durian trees, and that he followed her deep into the forest. **This is his own claim. Do not imply dementia. Respectful to an elderly Iban/Sarawakian villager.**

## NEVER DRAW (hard)
No woman, no figure, no silhouette, no long hair, no dress, no face, no hand, no reflection. The device is ABSENCE: footprints of one man only going deeper, a second set of nothing, durian trees, a parang left in a fresh cut, a trail of fallen durian flowers (soft and pale) leading into the forest, ferns parting ahead of him as if someone just walked through.

## Cast (`./cast`: horror8 + horror11/12)
Renggi = `penduduk(..., { old: true })` (elderly man, cap or no hat, parang, rubber boots); villagers = `penduduk`/`kawan`; Bomba/APM/police = `penyelamat`; family = `keluarga`. For weak/seated in the hut: the seated rig posture used in horror16/horror18.

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-4.94 · leaves 4.94-9.75 · search 9.75-14.92 · night 14.92-17.2 · found 17.2-22.17 · road 22.17-26.77 · police 26.77-33.07 · follow 33.07-36.67 · nobody 36.67-40.74 · question 40.74-43.44 · end 43.44-45.04.
Cues: durian wanita cantik | renggi kebun pulang | keluarga bomba | malam sunyi | pondok lemah | jalan hilang | polis mendakwa menebang | mengikut hutan2 | wanita4 | siapa2 komen smash.
walkPhase: leaves (walking to the orchard), search, follow. breathPhase: night. heartPulse: question. Dissolves at the starts of search, night, found, follow, question.

## Shot plan
- **hook**: frame 0 = a durian orchard at the forest edge in hazy afternoon light: a parang stuck in a half-cut durian trunk, fallen durian, pale durian flowers on the ground forming a faint trail into the dark forest, ferns at the trail mouth swaying as if someone just passed (movement), insects. At [cantik] the ferns part slightly further in.
- **leaves**: morning 7.30 am: Renggi walking from his kampung house (Sarawak longhouse-style or wooden house) toward the orchard with a parang and a basket (walkPhase); at [pulang] the empty path at dusk, his family on the verandah.
- **search**: villagers with torches calling at night (walkPhase); at [bomba] daytime: Bomba, police and APM at the orchard edge.
- **night**: alone with Renggi in the dark forest (breathPhase), side view, fireflies, a faint pale glow ahead that never resolves into anything.
- **found**: afternoon, a small wooden roadside hut (pondok) by a main road; at [pondok] villagers find him sitting inside, weak; one kneels with water.
- **road**: a top-down map: the orchard, the forest, his path out to the main road, the hut "TIDAK JAUH" from where he vanished; at [hilang] a short line between the two points.
- **police**: a police station / briefing: a police chief (side view, generic uniform, no real insignia) speaking; then cut to the amber "katanya" tint: Renggi cutting a durian tree with a parang (the woman is NEVER shown, only his glance to the side and fallen flowers settling).
- **follow**: katanya tint: Renggi walking deeper into the forest along the flower trail (walkPhase), the canopy closing; at [hutan2] wide: tiny figure, huge forest.
- **nobody**: the empty flower trail in the forest, dusk, mist; slow push-in.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror22`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror22 node scripts/bridge-stills.mjs out/horror22/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤5 rounds); sheet `python3 -I scripts/sheet.py out/horror22/<you>_ out/horror22/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Watch for hard-edged black areas in the lower frame. Never run a full render; never kill processes you didn't start.
