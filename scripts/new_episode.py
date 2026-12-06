#!/usr/bin/env python3
"""Scaffold a new episode from an existing one (default: horror24, the latest best practice).

Usage:
  python3 scripts/new_episode.py 25                 # copies horror24 -> horror25
  python3 scripts/new_episode.py 25 --from 22 --out MyTitle

What it does (nothing is overwritten if the target exists):
  1. src/videos/horror<FROM>/  -> src/videos/horror<N>/   (identifiers HorrorFROM/HORRORFROM/horrorFROM renamed)
     The copied scenesA/B.ts render immediately as a placeholder; rewrite them for your story.
     BRIEF.md is replaced by a template to fill in.
  2. audio-pipeline/horror<FROM>/ scripts -> audio-pipeline/horror<N>/ (build_voice.py, make_timeline.py,
     audio/make_audio.py) + an empty voice/script.txt. No audio is copied: generate your own voice.
  3. Registers the composition in src/index.tsx.
  4. scripts/finish_horror<N>.sh (frames + mix -> master/phone MP4 at -14 LUFS).
Then follow the "Episode workflow" in PROMPT.md.
"""
import argparse, os, re, shutil, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ap = argparse.ArgumentParser()
ap.add_argument("n", type=int, help="new episode number (folder horror<n>)")
ap.add_argument("--from", dest="src", type=int, default=24, help="episode to copy (default 24)")
ap.add_argument("--out", default=None, help="output file stem for the finish script (default Horror<n>)")
a = ap.parse_args()
S, N = a.src, a.n
src_v, dst_v = f"{ROOT}/src/videos/horror{S}", f"{ROOT}/src/videos/horror{N}"
src_a, dst_a = f"{ROOT}/audio-pipeline/horror{S}", f"{ROOT}/audio-pipeline/horror{N}"
if not os.path.isdir(src_v): sys.exit(f"missing {src_v}")
if os.path.exists(dst_v) or os.path.exists(dst_a): sys.exit(f"horror{N} already exists: refusing to overwrite")

def ren(txt: str) -> str:
    # \b would fail on HORROR24_FRAMES (underscore is a word char), so guard digits only
    txt = re.sub(rf"Horror{S}(?!\d)", f"Horror{N}", txt)
    txt = re.sub(rf"HORROR{S}(?!\d)", f"HORROR{N}", txt)
    txt = re.sub(rf"horror{S}(?!\d)", f"horror{N}", txt)
    return txt

# 1. picture
os.makedirs(dst_v)
for f in sorted(os.listdir(src_v)):
    p = os.path.join(src_v, f)
    if not os.path.isfile(p) or f == "BRIEF.md": continue
    g = ren(f)
    if f.endswith((".ts", ".tsx", ".json")):
        open(os.path.join(dst_v, g), "w", encoding="utf-8").write(ren(open(p, encoding="utf-8").read()))
    else:
        shutil.copy(p, os.path.join(dst_v, g))
open(f"{dst_v}/BRIEF.md", "w", encoding="utf-8").write(f"""# Horror {N} "<TITLE>": brief

Project root `.` (repo root), folder `src/videos/horror{N}/`, composition `Horror{N}` (1080x1920, 30 fps).
**Read first:** `CLAUDE.md`, `docs/Horror Quality Standard - calm, smooth, synced.md`, `docs/Lessons Learned & Mistakes.md`,
then the latest best practice in `src/videos/horror{S}/` (scenesA/B). Language of on-screen text: <LANGUAGE>.

## Analytics rules
Frame 0 = strong MOVING image, subject in y 760-1100. Hook text (<= 8 words, 2 lines) at y 300-560, then the stamp.
A new visual idea every 2-3 s. LOOP: `question` ends on the same composition as hook frame 0.

## The story (TRUE REPORTS: list every source)
- <facts only; reported claims are "reportedly / katanya / 據說", never stated as fact>

## NEVER DRAW
No ghost, creature or face of the unseen. Show absence only.

## Cast / Timeline / Shot plan / Kit
<copy the structure of src/videos/horror{S}/BRIEF.md: shots with times from timeline.json, cues, walk/breath/heart, 80+ living details per shot>

## Rules
Edit ONLY scenesA.ts and scenesB.ts. Typecheck `npx tsc --noEmit 2>&1 | grep horror{N}`.
QA stills: `COMP=Horror{N} node scripts/bridge-stills.mjs out/horror{N}/q_ "f1,f2" 0.5`, sheet `python3 -I scripts/sheet.py out/horror{N}/q_ out/horror{N}/q_sheet.jpg`.
""")

# 2. audio pipeline (scripts only)
for rel in ["voice/build_voice.py", "make_timeline.py", "audio/make_audio.py"]:
    p = os.path.join(src_a, rel)
    if not os.path.isfile(p): continue
    os.makedirs(os.path.dirname(os.path.join(dst_a, rel)), exist_ok=True)
    open(os.path.join(dst_a, rel), "w", encoding="utf-8").write(ren(open(p, encoding="utf-8").read()))
os.makedirs(f"{dst_a}/voice/lines", exist_ok=True)
open(f"{dst_a}/voice/script.txt", "w", encoding="utf-8").write("")

# 3. register composition
idx = f"{ROOT}/src/index.tsx"; t = open(idx, encoding="utf-8").read()
imp = f'import {{ Horror{N}, HORROR{N}_FRAMES }} from "./videos/horror{N}/Horror{N}";\n'
comp = f'  <Composition id="Horror{N}" component={{Horror{N}}} durationInFrames={{HORROR{N}_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />\n'
if f'id="Horror{N}"' not in t:
    last_imp = list(re.finditer(r"^import .*\n", t, re.M))[-1]
    t = t[: last_imp.end()] + imp + t[last_imp.end():]
    last_comp = list(re.finditer(r"^\s*<Composition .*/>\n", t, re.M))[-1]
    t = t[: last_comp.end()] + comp + t[last_comp.end():]
    open(idx, "w", encoding="utf-8").write(t)

# 4. finish script
fs = f"{ROOT}/scripts/finish_horror{S}.sh"
if os.path.isfile(fs):
    txt = ren(open(fs, encoding="utf-8").read())
    txt = re.sub(r"OUT=out/\S+", f"OUT=out/{a.out or f'Horror{N}'}", txt)
    d = f"{ROOT}/scripts/finish_horror{N}.sh"; open(d, "w", encoding="utf-8").write(txt); os.chmod(d, 0o755)

print(f"""created horror{N} from horror{S}
next:
  1. write audio-pipeline/horror{N}/voice/script.txt (one narration line per row)
  2. python3 scripts/tts_elevenlabs.py horror{N}          (needs ELEVENLABS_API_KEY in your environment)
  3. python3 -I audio-pipeline/horror{N}/voice/build_voice.py   (edit KEY pauses first)
  4. edit names/cues in audio-pipeline/horror{N}/make_timeline.py, run it
  5. edit HookCard/LABELS/BEATS/KEY in src/videos/horror{N}/Horror{N}.tsx, fill BRIEF.md, rewrite scenesA/B.ts
  6. python3 -I audio-pipeline/horror{N}/audio/make_audio.py audio-pipeline/horror{N} src/videos/horror{N}/timeline.json
  7. render + scripts/finish_horror{N}.sh""")
