# Horror 18 "Dijaga Seorang Wanita" (Tinta Suluh 15, SIAPA YANG BAWA? EP 6): brief (QUALITY v2 + analytics rules)

Project root `/home/user/karakter/shorts-engine`, folder `src/videos/horror18/`, composition `Horror18` (1080x1920, 30 fps, 43.05 s = 1292 frames). **Read first:** `CLAUDE.md`, then the latest best practice in `src/videos/horror14/`, `horror15/` and `horror16/` (`scenesA.ts`/`scenesB.ts`). Kampung/belukar/search technique: `horror16` (Bintulu) and `horror11`/`horror4`.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. The engine draws the hook text "SEMALAMAN / DIJAGA WANITA?" at y 300-560, then the stamp "SIAPA WANITA ITU?" and "BALING · KEDAH · KISAH BENAR" at y 660. A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0. Export from scenesA `drawBelukarHook(c, p, L, t)`, `HOOK_CAM0`, `hookLights`, `HOOK_AMB`.

## The story (TRUE REPORTS: Harian Metro 20/12/2025, Buletin TV3; Bomba Baling chief Zulkhairi Mat Tanjil)
- An unnamed man, 77, of Kampung Bukit Rawa, Baling, Kedah, did not come home one evening in December 2025.
- 15 Bomba, 10 police, 5 APM and about 30 villagers searched about 2 km around the house through the night.
- The next morning at about 11.25 am villagers found him in scrub (belukar) about 500 m from the search area. He had cuts on his elbow and knees and was sent to Hospital Baling.
- He told villagers he was looked after ("dijaga") by a woman the whole time (katanya). **Do not imply dementia or illness. Keep him unnamed; no face detail** (simple rig, elderly, kopiah or cap, kain pelikat/sarong).

## NEVER DRAW
No woman, no figure, no silhouette, no ghost. The device is ABSENCE: a second dent in the grass beside where he sat, a folded kain batik draped over a branch near him, a small oil lamp/pelita? (no: nothing that invents facts; keep to a soft warm glow in the scrub at night that we never explain, and grass bending), a gentle hand-shaped light? NO. Just: grass parted, a sheltered nest-like spot, a warm low light that fades when the searchers' torches approach.

## Cast (`./cast`: horror8 + horror11/12)
The old man = `penduduk(..., { old: true })` (elderly); villagers = `penduduk`/`kawan`; Bomba/APM = `penyelamat`; family = `keluarga`/`mak`. For seated/weak: the rig seated posture as in horror16/scenesB (`found`).

## Timeline (ALWAYS CUE()/SHOT_RANGE())
hook 0-5.65 · elder 5.65-10.0 · search 10.0-16.5 · night 16.5-18.86 · found 18.86-23.1 · near 23.1-25.82 · hurt 25.82-29.64 · told 29.64-35.09 · nobody 35.09-38.4 · question 38.4-41.45 · end 41.45-43.05.
Cues: semalaman dijumpa wanita jaga | warga pulang | bomba kilometer | malam2 jejak | sebelas belukar | lima pencarian | siku hospital | kepada wanita2 | wanita3 tahu | siapa komen smash.
walkPhase: search. breathPhase: night (the old man alone in the dark scrub). heartPulse: question. Dissolves at the starts of search, night, found, told, question.

## Shot plan
- **hook**: frame 0 = night, dense belukar (lalang, resam ferns, rubber trees behind), a small sheltered hollow in the grass with TWO pressed-down spots side by side (one where he sits, curled, side view; one empty beside him), mist, fireflies; movement: grass and mist drifting, a faint warm glow on the empty spot. At [jaga] the glow pulses once and the grass beside him bends.
- **elder**: evening, a Kedah kampung house (stilt house, rubber trees, padi field edge, Gunung Jerai silhouette far), the old man's empty chair/rubber slippers at the steps, family looking out; at [pulang] the sun goes down.
- **search**: night search: Bomba, police, APM and villagers with torches in a line through rubber trees and scrub (walkPhase), calling; at [kilometer] top-down map with a 2 km ring around the house and torch dots.
- **night**: alone with him in the scrub at night (breathPhase), the second dent beside him, mist; at [jejak] wide: the torches pass far away.
- **found**: morning light, villagers push through the belukar; at [belukar] they find him sitting; a villager kneels; dew, spider webs, birds.
- **near**: top-down map: the 2 km ring, the house, and the find spot marked only 500 m from the search area (crisp labels: "RUMAH", "DITEMUI"); at [pencarian] a line measuring 500 m.
- **hurt**: close on a bandaged elbow and knee (no gore), an ambulance on the kampung road; at [hospital] it leaves.
- **told**: "katanya" amber tint + grain: the old man (seated on the house steps, side view) talking to villagers; then the scrub hollow at night with the empty spot glowing softly beside him; at [wanita2] the grass beside him shifts (nobody visible).
- **nobody**: the empty hollow in the morning, the second dent still pressed in the grass, dew; slow push-in.
- **question**: back to the hook composition (import from scenesA): ends EXACTLY on hook frame 0.
- **end**: black.

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror18`. QA stills: `BROWSER=/opt/pw-browsers/chromium COMP=Horror18 node scripts/bridge-stills.mjs out/horror18/<you>_ "f1,..." 0.5` (≤6 frames per call, ≤4 rounds); sheet `python3 -I scripts/sheet.py out/horror18/<you>_ out/horror18/<you>_sheet.jpg`. Text safe zones (labels y 200-430 left, captions y 1110-1460, stamps ~y 470, right 150 px of y 900-1600 clear). 80+ living details per shot, 3 depths, haze, eased motion, deterministic hash(). Never run a full render; never kill processes you didn't start.
