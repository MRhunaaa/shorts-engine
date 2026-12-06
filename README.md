# Shorts Engine: true-horror Shorts drawn entirely in code, in any language

A Remotion (React + canvas) engine that renders 1080x1920 vertical Shorts **entirely from code**: no AI images, no stock
footage. It is the engine behind the Malay true-horror channel **Tinta Suluh**, open-sourced with everything: 21 finished
episodes, the audio pipeline, the brief we give to AI builders, the research notes, and the channel's Obsidian vault
(lessons learned, strategy, workflow). Analytics numbers and commenter names were removed from the vault.

## Make your own channel in any language (the fast way)
Open **[PROMPT_EN.md](PROMPT_EN.md)** (or [Bahasa Indonesia](PROMPT.md) · [Bahasa Melayu](PROMPT_MS.md) · [한국어](PROMPT_KO.md)),
fill in 3 lines (language, region, channel name), and paste it into [Claude Code](https://claude.com/claude-code).
It sets up the repo, switches fonts and voice to your language, researches true stories from your region, and builds
upload-ready episodes with the exact rules that produced ours.

## What's inside
| Path | What |
|---|---|
| `src/videos/horror4` … `horror24` | 21 finished true-story episodes (Tinta Suluh 01-21). `horror24` is the newest template. Each has `BRIEF.md`, `timeline.json`, `scenesA/B.ts`. |
| `src/videos/shared/` | rig, typography, lighting, ink dissolves, captions. `lang.ts` picks the font fallback for your script (Latin, Korean, Japanese, Chinese, Thai, Arabic, Devanagari). |
| `audio-pipeline/horrorN/` | `voice/script.txt` → `build_voice.py` (per-line clips, pauses, word timings) → `make_timeline.py` → `audio/make_audio.py` (numpy-synthesized ambience + SFX). |
| `scripts/new_episode.py` | scaffold episode N from the latest template and register it. |
| `scripts/tts_elevenlabs.py` | one MP3 per narration line via ElevenLabs (`ELEVENLABS_API_KEY` env var). |
| `scripts/finish_horrorN.sh` | frames + mix → master and phone MP4 at -14 LUFS, true peak ≤ -1 dBFS, QA sheet. |
| `scripts/bridge-stills.mjs`, `sheet.py` | QA stills on cue frames and contact sheets. |
| `docs/` | quality standard, lessons learned, pipeline runbook, voice settings, rig spec. |
| `vault/` | the channel's Obsidian vault: HQ board, per-video notes, 90+ lessons, viral strategy report. |
| `research/` | story research notes with sources, growth playbook, horror psychology. |
| `src/videos/ice`, `flop`, `wright`, `dino`, `ward` | older cartoon true-story Shorts (circle-head rig). |

## Quick start (manual)
Requirements: Node 20+, Chrome or Chromium, ffmpeg, Python 3 with numpy and Pillow.
```bash
npm install
npx remotion studio src/index.tsx
```
```bash
npx remotion still src/index.tsx Horror24 out/test.jpg --frame=600 --scale=0.5
```
New episode:
```bash
python3 scripts/new_episode.py 25
```
```bash
python3 scripts/tts_elevenlabs.py horror25
```
```bash
python3 -I audio-pipeline/horror25/voice/build_voice.py && python3 -I audio-pipeline/horror25/make_timeline.py
```
```bash
python3 -I audio-pipeline/horror25/audio/make_audio.py audio-pipeline/horror25 src/videos/horror25/timeline.json
```
```bash
npx remotion render src/index.tsx Horror25 out/frames_horror25 --sequence --image-format=jpeg --jpeg-quality=95 --scale=0.666666666667
```
```bash
bash scripts/finish_horror25.sh
```
On Linux with a custom Chromium, add `--browser-executable=/path/to/chromium` to Remotion commands and set `BROWSER=` for `bridge-stills.mjs`.
`scripts/graph_refresh.sh` (optional) needs the `graphify` CLI for token-cheap code search.

## Rules the engine is built around
- `timeline.json` is the single source of timing for picture and sound.
- Frame 0 is a moving image with a ≤ 8-word hook; 40-50 s; a new visual idea every 2-3 s; the last shot loops to frame 0; end on an open question.
- True stories only, with sources; documentary voice; the supernatural is never stated as fact.
- Ghosts and creatures are never drawn; only absence. Minors are never named or shown in distress. No scripture or call to prayer as horror SFX.

## License
Code: MIT (see `LICENSE`). Docs, vault and research notes: CC BY 4.0. Voice audio is not included: generate your own.
The stories are real events retold from published news reports; please keep the sourcing and respect rules if you reuse them.
