#!/usr/bin/env python3
"""Generate one MP3 per narration line with ElevenLabs (any language eleven_multilingual_v2 supports).

Usage:
  export ELEVENLABS_API_KEY=...        # set it in your shell / .env, NEVER paste it into a chat
  python3 scripts/tts_elevenlabs.py horror25
  python3 scripts/tts_elevenlabs.py horror25 --voice nPczCjzI2devNBz1zQrb --model eleven_multilingual_v2 --only 3,7

Reads   audio-pipeline/<ep>/voice/script.txt   (one line of narration per non-empty row)
Writes  audio-pipeline/<ep>/voice/lines/L01.mp3, L02.mp3, ...
Per-line clips let build_voice.py place every line exactly (pauses before key lines) and re-take one line cheaply.
Default voice: "Brian" (deep, calm documentary). Pick any voice from your ElevenLabs library for your language.
"""
import argparse, json, os, sys, time, urllib.request, urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ap = argparse.ArgumentParser()
ap.add_argument("episode", help="folder name under audio-pipeline/, e.g. horror25")
ap.add_argument("--voice", default="nPczCjzI2devNBz1zQrb")
ap.add_argument("--model", default="eleven_multilingual_v2")
ap.add_argument("--stability", type=float, default=0.5)
ap.add_argument("--similarity", type=float, default=0.75)
ap.add_argument("--style", type=float, default=0.0)
ap.add_argument("--only", default="", help="comma list of line numbers to (re)generate")
ap.add_argument("--force", action="store_true", help="overwrite existing clips")
a = ap.parse_args()

key = os.environ.get("ELEVENLABS_API_KEY")
if not key: sys.exit("ELEVENLABS_API_KEY is not set (export it in your shell; never paste keys into chat)")
vd = os.path.join(ROOT, "audio-pipeline", a.episode, "voice")
lines = [l.strip() for l in open(os.path.join(vd, "script.txt"), encoding="utf-8") if l.strip()]
only = {int(x) for x in a.only.split(",") if x.strip()}
os.makedirs(os.path.join(vd, "lines"), exist_ok=True)

for i, text in enumerate(lines, 1):
    if only and i not in only: continue
    out = os.path.join(vd, "lines", f"L{i:02d}.mp3")
    if os.path.exists(out) and not a.force and not only:
        print(f"L{i:02d} exists, skip"); continue
    body = json.dumps({"text": text, "model_id": a.model,
                       "voice_settings": {"stability": a.stability, "similarity_boost": a.similarity,
                                          "style": a.style, "use_speaker_boost": True}}).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{a.voice}?output_format=mp3_44100_128", data=body,
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: open(out, "wb").write(r.read())
            print(f"L{i:02d} ok  {text[:60]}"); break
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode(errors="replace")
            if e.code in (429, 500, 502, 503) and attempt < 3: time.sleep(2 ** attempt * 3); continue
            sys.exit(f"L{i:02d} failed: HTTP {e.code} {msg}")
print("done: now run build_voice.py")
