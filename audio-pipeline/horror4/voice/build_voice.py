# Builds voice.wav for Horror 04 "Ikut Budak" (Tinta Suluh 01) from take2.mp3 + its word timestamps.
# 1) every pause between words is re-timed: normal gap -> GAP_COMMA/GAP_STOP/GAP_DOTS, plus a deliberate
#    silence before key lines (KEY); the silence is cut from / padded into the middle of the real pause (no clicks)
# 2) tempo x TEMPO (pitch kept)  3) LEAD s of silence at the start.
# Writes voice.wav and ../../../src/videos/horror4/words_global.json (word times in the final video timeline).
# usage: python -I build_voice.py words_take2.json
import json, subprocess, sys, wave, os, numpy as np
D = os.path.dirname(os.path.abspath(__file__))
TEMPO, LEAD, SR = 1.17, 0.4, 44100
GAP_WORD, GAP_COMMA, GAP_STOP, GAP_DOTS = 0.0, 0.22, 0.34, 0.46   # target gaps (original time) by the punctuation that ends the word
# extra silence (seconds, original time) inserted BEFORE these word indices' first word text (matched in order)
KEY = {"Dia tak pernah": 0.75, "satu bunyi": 0.55, "dia berjalan bersama": 0.75, "Kalau kau nampak": 0.9, "jangan ikut": 0.45}
src = json.load(open(sys.argv[1], encoding="utf-8"))
W = [w for w in src["words"] if w.get("type") == "word"]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(D, "take2.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
texts = [w["text"] for w in W]
def key_extra(i):
    for k, s in KEY.items():
        ks = k.split()
        if [t.strip(".,!?") for t in texts[i:i + len(ks)]] == ks: return s
    return 0.0
segs, newt, t_out, prev_end = [], [], 0.0, 0.0
PAD = 0.04  # keep this much of the real pause on both sides of a cut
for i, w in enumerate(W):
    s, e = w["start"], w["end"]
    gap = s - prev_end
    if i == 0: target = 0.0
    else:
        p = texts[i - 1]
        target = GAP_DOTS if p.endswith("...") else GAP_STOP if p.endswith((".", "!", "?")) else GAP_COMMA if p.endswith(",") else min(gap, 0.12)
        target += key_extra(i)
    if i > 0:
        if gap > target + 2 * PAD:   # shorten: keep PAD after prev word and PAD before this word, silence between
            a = int((prev_end + PAD) * SR); segs.append(x[int(prev_end * SR):a]); segs.append(np.zeros(int((target - 2 * PAD) * SR), np.float32)); t_out += target - PAD
            seg_from = s - PAD
        else:                        # gap already short: keep it, pad with silence if the target is longer
            segs.append(x[int(prev_end * SR):int(s * SR)])
            extra = max(0.0, target - gap); segs.append(np.zeros(int(extra * SR), np.float32)); t_out += gap + extra
            seg_from = s
        if gap > target + 2 * PAD: segs.append(x[int(seg_from * SR):int(s * SR)]); t_out += PAD
    else:
        segs.append(x[:int(s * SR)]); t_out += s
    segs.append(x[int(s * SR):int(e * SR)]); newt.append((t_out, t_out + (e - s))); t_out += e - s
    prev_end = e
segs.append(x[int(prev_end * SR):int(min(len(x) / SR, prev_end + 0.6) * SR)])
y = np.concatenate(segs)
tmp = os.path.join(D, "_retimed.wav")
with wave.open(tmp, "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
sped = subprocess.run(["ffmpeg", "-v", "error", "-i", tmp, "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
z = np.concatenate([np.zeros(int(LEAD * SR), np.float32), np.frombuffer(sped, dtype=np.float32)])
with wave.open(os.path.join(D, "voice.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(z, -1, 1) * 32767).astype(np.int16).tobytes())
os.remove(tmp)
out = [["N", w["text"], round(a / TEMPO + LEAD, 3), round(b / TEMPO + LEAD, 3)] for w, (a, b) in zip(W, newt)]
dst = os.path.join(D, "..", "..", "..", "src", "videos", "horror4", "words_global.json"); os.makedirs(os.path.dirname(dst), exist_ok=True)
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("voice", round(len(z) / SR, 2), "s; words", len(out), "first", out[0][2], "last end", out[-1][3])
