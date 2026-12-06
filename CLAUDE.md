# CLAUDE.md — how this project works (read first)

Remotion project that renders vertical Shorts fully from canvas code. One composition per video in `src/index.tsx`.

## Rules that produce the approved result
- Read `docs/Horror Quality Standard - calm, smooth, synced.md` and `docs/Lessons Learned & Mistakes.md` before building anything.
- `timeline.json` is the single source of truth (shots, cues, rhythms) for BOTH picture (`types.ts`: CUE, SHOT_RANGE, walkPhase, breathPhase, heartPulse) and audio (`audio-pipeline/*/audio/make_audio.py`). Never type a time twice.
- Calm horror: eased motion only (move/settle), no per-frame random, one sting at the end, silences before key lines.
- Size bible (1080x1920): standing adult wide 0.35 H, medium 0.6 H; head = 0.13 of body (the rig does it; never scale heads). Text safe zones: header/labels y 200-430 left, captions y 1110-1460 centre, keep the bottom 22 % and right 150 px (y 900-1600) clear.
- Detail: 40+ small living details per shot at 3 parallax depths with fog between; cache static detail in offscreen canvases per pass (`p.mode`) for render speed; deterministic `hash()` only.
- Characters are code-drawn (side-view rig in `src/videos/horror2/rig.ts`, cast in `src/videos/horror3/cast.ts`).
- Big builds: write the contract files first (types.ts, kit.ts, cast.ts signatures, BRIEF.md), then split shots across parallel agents, one file each, each doing QA stills on cue frames; the lead checks sizes, text zones and oddities before the full render.
- Shorts structure (from analytics, 30 Nov): frame-0 hook text ≤8 words, 40-50 s total, NO spoken place/date line (place in the hook subtitle, date in a header label; line 2 = a new reveal), loop ending = hook frame, open question CTA.
- True-story episodes: only facts the sources support, documentary voice, never claim the supernatural as fact; list sources.

## Token-safe workflow (user rule, 2026-11-27): graphify + Obsidian vault on EVERY prompt
1. Start of every task: `scripts/graph_refresh.sh` (rebuilds `graphify-out/graph.json` for the engine and `vault/graphify-out/` for the vault; skips if graphify is not installed).
2. Find code with the graph, not by reading whole files: `graphify query "<question>" --budget 1500`, `graphify explain "<symbol>"`, `graphify path "A" "B"`, `graphify affected "X"`. Read only the line ranges the graph points to.
3. Find project knowledge in the vault (`vault/` in this repo, or your own vault) the same way: `graphify query "<topic>" --graph vault/graphify-out/graph.json`, then `graphify section "<heading>" --graph vault/graphify-out/graph.json` for the exact note text.

## Any language
Set `SCRIPT` in `src/videos/shared/lang.ts` for non-Latin scripts. On-screen text lives in `HorrorN.tsx` (HookCard, LABELS, BEATS, end card) and captions come from `words_global.json` (split on spaces: put spaces between phrases for Japanese/Chinese/Thai). New episode: `scripts/new_episode.py N`, voice: `scripts/tts_elevenlabs.py horrorN`. Full workflow: `PROMPT_EN.md`.
4. End of every task: update the vault (HOME status board, video note, Production Log & Costs, Lessons Learned, Analytics) and re-run `scripts/graph_refresh.sh`.
5. Token safety never lowers quality: the quality bar (rig v4, 80+ details/shot, typography v2, natural Malay, QA stills on cue frames) stays the same.
