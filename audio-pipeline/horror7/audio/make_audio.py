"""Horror 07: voice + synthesized ambience/SFX, all placed from src/videos/horror7/timeline.json.
Calm horror: bed -12 dB vs voice, SFX <= -6 dB (peak <= 0.7x voice), one sting only (final smash).
Key beats: crickets follow TL.crickets (they stop dead on "satu bunyi" and on "jangan"); footsteps follow TL.walks; breath follows TL.breath.
Usage: python3 -I make_audio.py audio-pipeline/horror7 src/videos/horror7/timeline.json"""
import sys, subprocess, wave, json
import numpy as np

SR = 48000
P, TLF = sys.argv[1], sys.argv[2]
TL = json.load(open(TLF, encoding="utf-8")); C = TL["cues"]
TOTAL = TL["total"]; N = int(TOTAL * SR); t = np.arange(N) / SR
rng = np.random.default_rng(7)
SH = {s[0]: (s[1], s[2]) for s in TL["shots"]}


def add(buf, x, t0, g=1.0):
    i = int(round(t0 * SR))
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[: len(buf) - i]; buf[i: i + len(x)] += g * x
def filt(x, lp=None, hp=None, bp=None):
    n = len(x); X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    if lp: X *= 1 / (1 + (fr / lp) ** 4)
    if hp: X *= 1 / (1 + (hp / np.maximum(fr, 1)) ** 4)
    if bp: X *= np.exp(-((np.log(np.maximum(fr, 1)) - np.log(bp[0])) ** 2) / (2 * bp[1] ** 2))
    return np.fft.irfft(X, n)
def noise(dur, **k): return filt(rng.standard_normal(max(1, int(dur * SR))), **k)
def fade(x, a=0.01, r=0.05):
    n = len(x); e = np.ones(n); na, nr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return x * e
def reverb(x, rt=1.2, wet=0.4):
    n = int(rt * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-6.9 * tt / rt); ir = filt(ir, lp=3000); ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x) + n; F = 1 << int(np.ceil(np.log2(L)))
    y = np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[:L]; dry = np.zeros(L); dry[: len(x)] = x
    return (1 - wet) * dry + wet * y * 0.6
def gate(ranges, ramp=0.6):
    g = np.zeros(N)
    for a, b in ranges: g[int(max(0, a) * SR): int(min(TOTAL, b) * SR)] = 1.0
    K = max(2, int(ramp * SR)); cs = np.concatenate([[0.0], np.cumsum(g)])
    return (cs[np.clip(np.arange(N) + K // 2, 0, N)] - cs[np.clip(np.arange(N) - K // 2, 0, N)]) / K
def pad(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[: len(x)] += x
    return out

# ---------------- voice (already on the video timeline: lead + silences baked in)
with wave.open(f"{P}/voice/voice.wav", "rb") as w:
    vsr = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
if vsr != SR: v = np.interp(np.arange(int(len(v) * SR / vsr)) * vsr / SR, np.arange(len(v)), v)
voice = np.zeros(N); add(voice, fade(v, 0.005, 0.1), TL["voice"][0][3])

# ---------------- bed
smash = C["smash"]
drone = (np.sin(2 * np.pi * 41.2 * t) + 0.5 * np.sin(2 * np.pi * 61.7 * t + 0.4 * np.sin(2 * np.pi * 0.05 * t)))
drone *= 0.35 + 0.65 * np.clip((t - 4) / (smash - 4), 0, 1) ** 1.5
room = noise(TOTAL, lp=200) * 0.25
cr = np.zeros(N)
for k in range(int(TOTAL * 4)):
    t0 = rng.uniform(0, TOTAL); dur = 0.05; tt = np.arange(int(dur * SR)) / SR
    add(cr, np.sin(2 * np.pi * rng.uniform(4000, 4700) * tt) * (np.sin(2 * np.pi * 30 * tt) > 0) * np.sin(np.pi * tt / dur), t0, rng.uniform(0.1, 0.28))
crick = cr * 0.3 * gate([tuple(r) for r in TL["crickets"]], 0.12)
def murmur2(dur):
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 4)):
        s_ = fade(noise(0.18, bp=(rng.uniform(450, 900), 0.25)), 0.04, 0.08) + 0.5 * fade(noise(0.18, bp=(rng.uniform(1500, 2400), 0.2)), 0.04, 0.08)
        add(out, s_, k * 0.24 + rng.uniform(0, 0.06), rng.uniform(0.4, 1.0))
    return filt(reverb(out, 1.2, 0.5), lp=1800)
def river(dur): return noise(dur, bp=(1100, 0.7)) * 0.5 + noise(dur, bp=(3500, 0.5)) * 0.15
def river(dur): return noise(dur, bp=(1100, 0.7)) * 0.5 + noise(dur, bp=(3500, 0.5)) * 0.15
riv = river(TOTAL) * 0.35 * gate([SH["azan"], SH["empty"], SH["found"], SH["maghrib"]], 0.8)
bamboo = np.zeros(N)
for k in range(26):
    t0 = rng.uniform(SH["azan"][0], SH["empty"][1]) if k < 18 else rng.uniform(*SH["found"]); tt = np.arange(int(0.5 * SR)) / SR
    add(bamboo, filt(np.sin(2 * np.pi * np.cumsum(180 + 90 * tt) / SR) * np.exp(-tt / 0.18) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * tt)), bp=(400, 0.6)), t0, rng.uniform(0.2, 0.5))
tv = filt(noise(TOTAL, bp=(900, 0.5)) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t)), lp=2000) * 0.25 * gate([SH["kitchen"], SH["grumble"]], 0.6)
crowd = np.zeros(N); add(crowd, murmur2(SH["wait"][1] - C["sepuluh"] + 0.3), C["sepuluh"] - 0.2, 0.3); add(crowd, murmur2(4.0), C["orangKampung"] - 0.3, 0.25)
prayer = filt(murmur2(4.5), lp=900) * 1.0
drone *= 1 - 0.55 * gate([SH["kitchen"], SH["grumble"]], 1.0)
drone += 0.22 * (np.sin(2 * np.pi * 110 * t) + np.sin(2 * np.pi * 155.6 * t)) * gate([SH["empty"], (SH["maghrib"][0], smash)], 1.2)
bed = drone + room + crick + riv + bamboo * 0.6 + tv + crowd
add(bed, prayer, C["solat"] - 0.6, 0.25)
# ---------------- SFX
sfx = np.zeros(N)
def thud(f=50, dur=0.8, d=0.22): tt = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * tt * (1 - 0.25 * tt)) * np.exp(-tt / d)
def click(): return fade(noise(0.035, hp=1500), 0.001, 0.025)
def gravel(): return pad(fade(noise(0.12, bp=(900, 0.7)), 0.004, 0.09), 0.5 * fade(noise(0.08, bp=(3000, 0.5)), 0.002, 0.06))
def grass(): return fade(noise(0.18, bp=(2600, 0.6)), 0.02, 0.12) * 0.7
def pole(): tt = np.arange(int(0.12 * SR)) / SR; return pad(np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt / 0.02) * 0.5, fade(noise(0.05, bp=(1200, 0.5)), 0.001, 0.04))
def air(dur=1.0): return fade(noise(dur, lp=600), dur * 0.45, dur * 0.5)
def heart(): return thud(48, 0.35, 0.09)
def breath_in(dur=1.1): return fade(noise(dur, bp=(1100, 0.5)), dur * 0.4, dur * 0.4) * 0.5
def breath_out(dur=1.3): return fade(noise(dur, bp=(700, 0.5)), dur * 0.2, dur * 0.6) * 0.45
def bird(): tt = np.arange(int(0.18 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(3200 + 1500 * np.sin(2 * np.pi * 9 * tt)) / SR) * np.sin(np.pi * tt / 0.18)
def rooster():
    tt = np.arange(int(1.3 * SR)) / SR; f = np.where(tt < 0.25, 500 + 900 * tt / 0.25, 1400 - 500 * np.clip((tt - 0.25) / 1.0, 0, 1))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * tt)) * np.sin(np.pi * tt / 1.3)
def drip(): tt = np.arange(int(0.15 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(1400 + 1800 * tt / 0.15) / SR) * np.exp(-tt / 0.03)
def murmur(dur=1.6):  # far-off indistinct voices (formant-filtered noise syllables)
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 4)):
        s = fade(noise(0.18, bp=(rng.uniform(450, 900), 0.25)), 0.04, 0.08) + 0.5 * fade(noise(0.18, bp=(rng.uniform(1500, 2400), 0.2)), 0.04, 0.08)
        add(out, s, k * 0.24 + rng.uniform(0, 0.06), rng.uniform(0.4, 1.0))
    return filt(reverb(out, 1.5, 0.6), lp=1800)
def tick(): tt = np.arange(int(0.03 * SR)) / SR; return np.sin(2 * np.pi * 3300 * tt) * np.exp(-tt / 0.006)
def rope(): return fade(noise(1.2, bp=(1800, 0.7)), 0.05, 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * np.arange(int(1.2 * SR)) / SR))
def steam(dur=2.0): return fade(noise(dur, bp=(5000, 0.5)), 0.5, 0.8) * 0.25
def sting():
    tt = np.arange(int(2.2 * SR)) / SR
    return pad(sum(np.sin(2 * np.pi * f * tt) for f in (196, 207.7, 293.7, 311.1, 622.3)) * np.exp(-tt / 0.7) / 3, noise(2.2, lp=2500)[: len(tt)] * np.exp(-tt / 0.15))

def sandal(): return pad(fade(noise(0.07, bp=(1400, 0.6)), 0.002, 0.05), 0.6 * fade(noise(0.1, bp=(600, 0.6)), 0.003, 0.08))
def leaves(): return pad(fade(noise(0.16, bp=(3000, 0.7)), 0.01, 0.12) * 0.8, 0.4 * fade(noise(0.1, bp=(900, 0.5)), 0.004, 0.08))
def radio(): return pad(fade(noise(0.25, bp=(2500, 0.3)), 0.002, 0.05) * 0.7, fade(noise(0.6, bp=(1200, 0.25)), 0.02, 0.2) * 0.35)
def chicken(): tt = np.arange(int(0.22 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(900 + 500 * np.sin(2 * np.pi * 14 * tt)) / SR) * np.sin(np.pi * tt / 0.22)
def moto(dur=3.0): tt = np.arange(int(dur * SR)) / SR; f = 90 + 30 * np.sin(np.pi * tt / dur); return filt(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * tt / dur) ** 2, lp=900) * 0.4
def cap(): return pad(fade(noise(0.06, hp=2500), 0.001, 0.05), 0.6 * fade(noise(0.05, hp=3500), 0.001, 0.04))
def gulp(): tt = np.arange(int(0.18 * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(260 - 120 * tt / 0.18) / SR) * np.sin(np.pi * tt / 0.18) * 0.7
def pen(dur): return fade(noise(dur, bp=(4200, 0.4)), 0.05, 0.1) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3.3 * np.arange(int(dur * SR)) / SR))) * 0.45
def strange():   # the reported "bunyi yang agak aneh": kept indistinct (low, muffled, short), nothing more is known
    tt = np.arange(int(1.1 * SR)) / SR; f = 170 + 25 * np.sin(2 * np.pi * 1.3 * tt)
    return filt(reverb(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 1.1) ** 2 * 0.6 + noise(1.1, bp=(500, 0.4))[:len(tt)] * 0.3, 1.0, 0.5)[: len(tt)], lp=700)

def sandal(): return pad(fade(noise(0.07, bp=(1400, 0.6)), 0.002, 0.05), 0.6 * fade(noise(0.1, bp=(600, 0.6)), 0.003, 0.08))
def leaves(): return pad(fade(noise(0.16, bp=(3000, 0.7)), 0.01, 0.12) * 0.8, 0.4 * fade(noise(0.1, bp=(900, 0.5)), 0.004, 0.08))
def radio(): return pad(fade(noise(0.25, bp=(2500, 0.3)), 0.002, 0.05) * 0.7, fade(noise(0.6, bp=(1200, 0.25)), 0.02, 0.2) * 0.35)
def bush(): return fade(noise(0.6, bp=(2200, 0.8)), 0.05, 0.4) * 0.8
def river(dur): return noise(dur, bp=(1100, 0.7)) * 0.5 + noise(dur, bp=(3500, 0.5)) * 0.15
def car(dur=4.0): tt = np.arange(int(dur * SR)) / SR; return filt((np.sin(2 * np.pi * (48 + 10 * tt / dur) * tt) + 0.4 * noise(dur, lp=300)[:len(tt)]) * np.sin(np.pi * tt / dur) ** 2, lp=600) * 0.6
def far_voice(dur=1.6, f0=520):  # an indistinct far call (no words): formant-filtered tone bursts, reverb, low-passed
    out = np.zeros(int(dur * SR))
    for k in range(3):
        tt = np.arange(int(0.42 * SR)) / SR; f = f0 + 60 * np.sin(np.pi * tt / 0.42)
        v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.42) ** 2
        add(out, filt(v + 0.3 * noise(0.42, bp=(f0 * 2.2, 0.3))[:len(tt)], bp=(f0 * 1.8, 0.6)), k * 0.5, 1.0)
    return filt(reverb(out, 2.4, 0.7)[: len(out)], lp=1500)
def shout(dur=1.0): return far_voice(dur, 300) * 1.4
def rope2(): return fade(noise(1.4, bp=(1600, 0.7)), 0.05, 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * np.arange(int(1.4 * SR)) / SR))
def carabiner(): tt = np.arange(int(0.08 * SR)) / SR; return np.sin(2 * np.pi * 2600 * tt) * np.exp(-tt / 0.015) + 0.5 * np.sin(2 * np.pi * 3900 * tt) * np.exp(-tt / 0.01)
def pebbles(): out = np.zeros(int(1.2 * SR)); [add(out, fade(noise(0.04, bp=(rng.uniform(1500, 4000), 0.4)), 0.001, 0.03), rng.uniform(0, 1.1), rng.uniform(0.3, 1.0)) for _ in range(14)]; return out
def azan_tone(dur):  # distant, reverent sustained call (melodic tone only, no words), heavily softened
    tt = np.arange(int(dur * SR)) / SR; f = 330 + 30 * np.sin(2 * np.pi * 0.35 * tt) + 15 * np.sin(2 * np.pi * 5 * tt)
    return filt(reverb(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dur) ** 0.5 * 0.5, 2.5, 0.6)[: len(tt)], lp=1400)
add(sfx, thud(34, 2.0, 0.6), 0.0, 0.3)
for k in range(3): add(sfx, thud(70 - k * 8, 0.6, 0.12), C["titleIn"] + k * 0.42, 0.45)
for d in TL["dissolves"]: add(sfx, air(), d - 0.5, 0.3)
def sizzle(dur): return fade(noise(dur, bp=(5000, 0.6)) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * np.arange(int(dur * SR)) / SR))), 0.2, 0.3) * 0.5
def moto_start():
    tt = np.arange(int(2.6 * SR)) / SR; f = np.where(tt < 0.5, 25 + 30 * tt, 40 + 25 * np.sin(np.pi * np.clip((tt - 0.5) / 2.1, 0, 1)))
    return filt(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, tt / 0.3) * np.where(tt > 1.6, np.exp(-(tt - 1.6) / 0.5), 1), lp=800) * 0.5
def clock(): tt = np.arange(int(0.03 * SR)) / SR; return np.sin(2 * np.pi * 3000 * tt) * np.exp(-tt / 0.006)
def ring(dur=0.9): tt = np.arange(int(dur * SR)) / SR; return (np.sin(2 * np.pi * 440 * tt) + np.sin(2 * np.pi * 480 * tt)) * 0.3 * (tt < 0.8)
add(sfx, sizzle(C["umur"] - C["masak"] + 1.0), C["masak"] - 0.3, 0.5)
add(sfx, click(), C["takCukup"] + 0.1, 0.25)                     # empty egg tray lid
for wi, (a, b, per) in enumerate(TL["walks"]):
    k = 0
    while a + k * per / 2 < b: add(sfx, sandal() if wi < 2 else leaves(), a + k * per / 2, 0.28); k += 1
add(sfx, moto_start(), C["enjin"] - 0.1, 0.55)
for k in range(int(C["telefon"] - SH["wait"][0])): add(sfx, clock(), SH["wait"][0] + 0.2 + k, 0.2)   # wall clock on whole seconds from shot start + 0.2
for k in range(2): add(sfx, ring(), C["telefon"] + 0.2 + k * 1.6, 0.25)
for k in range(5): add(sfx, click(), C["sepuluh"] + 0.3 + k * 0.6, 0.2)   # torches on
add(sfx, azan_tone(C["nampak"] - C["azan"] + 0.4), C["azan"] - 0.4, 0.45)
add(sfx, click(), C["nampak"] - 0.2, 0.3)
add(sfx, heart(), C["takAda"], 0.45)
for k in range(12): add(sfx, bird(), SH["found"][0] + 0.3 + k * 0.6 + rng.uniform(0, 0.25), 0.12)
add(sfx, rooster(), SH["found"][0] + 0.9, 0.15)
hp = TL["heart"]; k = 0
while hp["from"] + k * hp["period"] < hp["to"]:
    ts = hp["from"] + k * hp["period"]; add(sfx, heart(), ts, 0.5); add(sfx, heart(), ts + 0.22, 0.3); k += 1
bp = TL["breath"]; k = 0
while bp["from"] + k * bp["period"] < bp["to"]:
    ts = bp["from"] + k * bp["period"]; add(sfx, breath_in(), ts, 0.3); add(sfx, breath_out(), ts + bp["period"] * 0.45, 0.28); k += 1
add(sfx, sting(), smash - 0.05, 0.9); add(sfx, thud(36, 1.4), smash, 1.0); add(sfx, thud(45, 0.8), C["stampEnd"], 0.6)

# ---------------- level lock
def grms(x):
    fr = int(0.4 * SR); r = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(0, len(x) - fr, fr // 2)])
    thr = 10 ** (-40 / 20) * np.max(r); return np.sqrt(np.mean(r[r > thr] ** 2))
gv = grms(voice)
bed *= (gv * 10 ** (-12 / 20)) / grms(bed)
sfx *= (gv * 10 ** (-6 / 20)) / grms(sfx)
pk = np.max(np.abs(voice)); sp = np.max(np.abs(sfx))
if sp > 0.7 * pk: sfx *= 0.7 * pk / sp
mix = voice + bed + sfx; mix /= max(1.0, np.max(np.abs(mix)) / 0.98)
with wave.open(f"{P}/audio/mix.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print("bed dB:", round(20 * np.log10(grms(bed) / gv), 2), "| sfx dB:", round(20 * np.log10(grms(sfx) / gv), 2),
      "| sfx peak x voice:", round(np.max(np.abs(sfx)) / pk, 2), "| dur:", TOTAL)
