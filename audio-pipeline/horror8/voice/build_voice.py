# Builds voice.wav for Horror8 "Puteri Gunung Singai" (Tinta Suluh 05) from 11 per-line clips (lines/L01..L11.mp3,
# Composio ElevenLabs instant account, voice Brian, eleven_multilingual_v2). No transcription tool on that account, so:
# line times are exact (we place every clip ourselves); words inside a line are spread over the speech islands
# (energy envelope) split at punctuation, weighted by characters.
# Writes voice.wav + ../../../src/videos/horror8/words_global.json ([["N", word, start, end], ...]).
import json, subprocess, wave, os, re, numpy as np
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100
LEAD = 0.05                                   # new rule: voice starts at 0
GAP = 0.34                                    # normal gap between lines
KEY = {7: 0.55, 10: 0.45, 11: 0.6}            # extra silence BEFORE these line numbers (1-based)
EXPAND = {6: 0.32}                            # "Satu hari. Tiga hari. Enam hari." read too fast: open a pause between its phrases
ISL = {6: (-55, 0.03)}                        # per-line island detection (thr dBFS, min gap s)
lines = [l for l in open(os.path.join(D, "script.txt"), encoding="utf-8").read().splitlines() if l.strip()]
def load(i):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(D, "lines", f"L{i:02d}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()
def islands(x, thr_db=-38, min_gap=0.13):
    hop = int(0.01 * SR); n = len(x) // hop
    env = np.array([np.sqrt(np.mean(x[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(n)])
    on = 20 * np.log10(env) > thr_db
    segs, k = [], 0
    while k < n:
        if on[k]:
            j = k
            while j < n and on[j]: j += 1
            segs.append([k * 0.01, j * 0.01]); k = j
        else: k += 1
    merged = []
    for s in segs:
        if merged and s[0] - merged[-1][1] < min_gap: merged[-1][1] = s[1]
        else: merged.append(s)
    return [s for s in merged if s[1] - s[0] > 0.05]
out_audio, words, t = [np.zeros(int(LEAD * SR), np.float32)], [], LEAD
line_times = []
for i, text in enumerate(lines, 1):
    x = load(i); isl = islands(x, *ISL.get(i, (-38, 0.13)))
    if i in EXPAND:   # rebuild the clip with extra silence between islands
        parts, nis, tt = [], [], 0.0
        for k, (a, b) in enumerate(isl):
            a2, b2 = max(0, a - 0.02), b + 0.04; seg = x[int(a2 * SR):int(b2 * SR)].copy()
            fd = int(0.006 * SR); seg[:fd] *= np.linspace(0, 1, fd); seg[-fd:] *= np.linspace(1, 0, fd)
            if k: parts.append(np.zeros(int(EXPAND[i] * SR), np.float32)); tt += EXPAND[i]
            parts.append(seg); nis.append([tt + 0.02, tt + 0.02 + (b - a)]); tt += len(seg) / SR
        x = np.concatenate(parts); isl = nis
    s0, e0 = max(0, isl[0][0] - 0.03), min(len(x) / SR, isl[-1][1] + 0.06)
    if i > 1:
        g = GAP + KEY.get(i, 0.0); out_audio.append(np.zeros(int(g * SR), np.float32)); t += g
    clip = x[int(s0 * SR):int(e0 * SR)]
    fade = int(0.008 * SR); clip[:fade] *= np.linspace(0, 1, fade); clip[-fade:] *= np.linspace(1, 0, fade)
    out_audio.append(clip)
    isl = [[a - s0, b - s0] for a, b in isl]
    # phrases split at punctuation
    toks = text.split(); phrases, cur = [], []
    for w in toks:
        cur.append(w)
        if re.search(r"[.,?!]$", w): phrases.append(cur); cur = []
    if cur: phrases.append(cur)
    if len(phrases) != len(isl):   # fall back: merge islands / phrases into one span
        spans = [[isl[0][0], isl[-1][1]]]; groups = [toks]
    else:
        spans, groups = isl, phrases
    for (a, b), grp in zip(spans, groups):
        wts = np.array([len(w.strip(".,?!")) + 1.5 for w in grp], float); cum = np.concatenate([[0], np.cumsum(wts)]) / wts.sum()
        for k, w in enumerate(grp):
            words.append(["N", w, round(t + a + (b - a) * cum[k], 3), round(t + a + (b - a) * cum[k + 1] - 0.02, 3)])
    line_times.append([i, round(t, 3), round(t + len(clip) / SR, 3), len(phrases), len(isl)])
    t += len(clip) / SR
y = np.concatenate(out_audio + [np.zeros(int(0.5 * SR), np.float32)])
with wave.open(os.path.join(D, "voice.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
dst = os.path.join(D, "..", "..", "..", "src", "videos", "horror8", "words_global.json"); os.makedirs(os.path.dirname(dst), exist_ok=True)
json.dump(words, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(line_times, open(os.path.join(D, "line_times.json"), "w"), indent=0)
for lt, txt in zip(line_times, lines): print(lt, txt[:60])
print("voice", round(len(y) / SR, 2), "s; speech ends", round(t, 2), "; words", len(words))
