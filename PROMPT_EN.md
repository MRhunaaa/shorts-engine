# One-paste prompt (Claude Code), any language

1. Fill in the 3 lines at the top of the box: your language, your country or region, and your channel name.
2. Copy everything inside the box.
3. Paste it into Claude Code (the desktop app, CLI, or claude.ai/code) in an empty folder.

Other languages of this prompt: [Bahasa Indonesia](PROMPT.md) · [Bahasa Melayu](PROMPT_MS.md) · [한국어](PROMPT_KO.md).

```text
LANGUAGE = English              (e.g. Malay, Indonesian, Korean, Japanese, Spanish, Tagalog, Thai, Arabic…)
REGION   = United Kingdom       (where the true stories come from, e.g. Malaysia, Java, Korea, Mexico)
CHANNEL  = My Channel           (your channel name, shown on the end card)

You are my Shorts producer and animator. Use the open-source engine https://github.com/MRhunaaa/shorts-engine
(MIT). It renders 1080x1920 true-horror Shorts entirely from code (Remotion canvas, no AI images, no stock).
Everything you need is inside the repo: CLAUDE.md, docs/, vault/ (the original channel's knowledge base),
research/, and 21 finished example episodes in src/videos/horror4 … horror24.

1) SETUP
- Clone the repo (or download the main.zip). Install or check: Node 20+, Chrome/Chromium, ffmpeg, Python 3 + numpy + Pillow. Run `npm install`.
- Read before building: CLAUDE.md, PROMPT_EN.md (this file), docs/Horror Quality Standard - calm, smooth, synced.md,
  docs/Lessons Learned & Mistakes.md, vault/Lessons Learned & Mistakes.md (newest lessons, 90+),
  vault/Strategi Viral (Research Report 29 Nov).md (what the analytics taught us), src/videos/horror24/BRIEF.md.
- Test: render one still of Horror24 (`npx remotion still src/index.tsx Horror24 out/test.jpg --frame=600 --scale=0.5`) and show it to me.

2) LANGUAGE SETUP (do this once, for LANGUAGE)
- src/videos/shared/lang.ts: set SCRIPT ("latin" for Latin letters; "kr" Korean, "jp" Japanese, "sc" Chinese,
  "th" Thai, "ar" Arabic, "hi" Hindi/Devanagari). This adds the right Noto font fallback.
- All narration, hook text, labels, captions, stamps, end card and the YouTube title/description are written in LANGUAGE,
  in natural spoken style (how a native documentary narrator talks, not a translation).
- For languages without spaces (Japanese, Chinese, Thai), put a space between short phrases in script.txt:
  the caption chunks and cue words are split on spaces.
- Voice: ElevenLabs eleven_multilingual_v2 (supports ~30 languages). Pick a calm, deep, native-sounding narrator for LANGUAGE.
  The key is an environment variable ELEVENLABS_API_KEY that I set myself; NEVER ask me to paste keys in chat.
  (If an ElevenLabs connector or MCP is available, you may use that instead.)
- Localise the look to REGION: buildings, clothes, vehicles, plants, signs (generic, no real brands) in kit.ts and cast.ts.

3) MY VAULT (Obsidian, optional but recommended)
- Use the repo's vault/ as a template. Keep "00 HOME - Channel HQ" (status board), one note per video
  (script, sources, shot list, cues, QA), "Lessons Learned & Mistakes", "Ideas Backlog", "Production Log & Costs".
  Update it after every work session.

4) EPISODE WORKFLOW (mandatory: this is what makes it good)
a. Research 5 TRUE stories from REGION with at least 2 reliable sources each (news, archives, official statements).
   I pick one. Write the sources into the episode note.
b. `python3 scripts/new_episode.py <N>` (copies horror24 as the template and registers the composition).
c. Script: 9-11 lines, 40-50 seconds spoken. Line 1 = the hook. NO spoken place/date line (place goes in the hook
   subtitle, date in a header label). Line 2 = a new reveal. The second-to-last line returns to the opening image.
   The last line = an open question to the viewer + "comment below".
   Write it to audio-pipeline/horror<N>/voice/script.txt (one line per row).
d. `python3 scripts/tts_elevenlabs.py horror<N>` → per-line MP3s. Listen to each line, then re-take bad lines with `--only 3,7`.
e. Edit KEY pauses in voice/build_voice.py (a 0.3-0.45 s silence before key lines), run it → voice.wav + words_global.json + line_times.json.
f. Edit names and cues in make_timeline.py (shot names; cue = a word in the narration), run it → timeline.json.
   timeline.json is the SINGLE source of timing for picture AND sound. Never type a time twice.
g. Horror<N>.tsx: HookCard (≤ 8 words over 2 lines, chars × size × 0.62 ≤ 1000 px per line), LABELS, BEATS, the KEY word set,
   and the end card with CHANNEL. Write BRIEF.md like horror24/BRIEF.md (story, NEVER DRAW, cast, timeline, shot plan, kit).
h. Draw the shots in scenesA.ts and scenesB.ts. For big builds, split the shots across 2 parallel agents (one file each).
   Each agent renders QA stills on cue frames (scripts/bridge-stills.mjs + scripts/sheet.py) and fixes what looks off.
   80+ small living details per shot, 3 parallax depths and haze, eased motion only, deterministic hash() (no per-frame random).
   Frame 0 = a strong MOVING image. Show a new visual idea every 2-3 s. The `question` shot ends EXACTLY on hook frame 0 (loop).
i. Audio: write audio/make_audio.py ambience + SFX from timeline.json (bed -12 dB vs voice, SFX ≤ -6 dB, one sting at the end),
   copy mix.wav to public/horror<N>_mix.wav.
j. Render: `npx remotion render src/index.tsx Horror<N> out/frames_horror<N> --sequence --image-format=jpeg --jpeg-quality=95 --scale=0.666666666667`
   then `scripts/finish_horror<N>.sh` → master + phone MP4 at -14 LUFS, true peak ≤ -1 dBFS. Show me the QA sheet before uploading.

5) CONTENT RULES (never break these)
- TRUE stories only, with sources. Documentary voice: "reportedly", "witnesses said", "according to…" (or the LANGUAGE
  equivalent). Never state the supernatural as fact.
- NEVER draw ghosts, creatures or faces of the unseen. Show absence only: empty doorways, light, sound, reactions.
- Respect real people: never name or show the face of a minor; no mocking of the dead, of victims or of religion.
  No scripture or call-to-prayer audio used as horror SFX.
- Quality is never lowered to save time or tokens.

6) PUBLISHING
- If a YouTube/TikTok connector is available: always upload PRIVATE first (or scheduled with publishAt), mark
  "altered or synthetic content" = yes, not made for kids, and ask my permission before anything becomes public.
- Post daily at your audience's evening prime time. Reply to comments in LANGUAGE.

7) START NOW
After setup, give me 5 true-story ideas from REGION with their sources. I pick one; you build it all the way to an
upload-ready video. Don't ask many questions: make the call yourself whenever there is a sensible default.
```

Tip: to make another niche (history, mysteries, science), keep sections 2, 4 and 6 and rewrite section 5.
