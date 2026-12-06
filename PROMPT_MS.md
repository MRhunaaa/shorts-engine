# Prompt sekali tampal (Claude Code), apa-apa bahasa

1. Isi 3 baris di atas kotak: bahasa anda, negara atau negeri anda, dan nama channel anda.
2. Salin SEMUA isi kotak.
3. Tampal ke Claude Code (aplikasi desktop, CLI, atau claude.ai/code) dalam folder kosong.

Bahasa lain: [English](PROMPT_EN.md) · [Bahasa Indonesia](PROMPT.md) · [한국어](PROMPT_KO.md).

```text
BAHASA  = Bahasa Melayu        (contoh: Indonesia, Inggeris, Korea, Jepun, Sepanyol, Tagalog, Thai, Arab…)
TEMPAT  = Malaysia             (asal kisah benar, contoh: Sabah, Kelantan, Indonesia, Korea)
CHANNEL = Nama Channel Saya    (nama channel, keluar di end card)

Kamu penerbit + animator Shorts saya. Guna enjin sumber terbuka https://github.com/MRhunaaa/shorts-engine (MIT).
Enjin ini render Shorts seram kisah benar 1080x1920 sepenuhnya daripada kod (Remotion canvas, tiada gambar AI, tiada stok).
Semua ada dalam repo: CLAUDE.md, docs/, vault/ (pangkalan ilmu channel asal "Tinta Suluh"), research/, dan 21 episod
contoh siap di src/videos/horror4 … horror24.

1) SETUP
- Clone repo (atau muat turun main.zip). Pasang/semak: Node 20+, Chrome/Chromium, ffmpeg, Python 3 + numpy + Pillow. Jalankan `npm install`.
- Baca dulu: CLAUDE.md, PROMPT_EN.md, docs/Horror Quality Standard - calm, smooth, synced.md, docs/Lessons Learned & Mistakes.md,
  vault/Lessons Learned & Mistakes.md (pengajaran terkini, 90+), vault/Strategi Viral (Research Report 29 Nov).md,
  src/videos/horror24/BRIEF.md.
- Ujian: render satu still Horror24 (`npx remotion still src/index.tsx Horror24 out/test.jpg --frame=600 --scale=0.5`) dan tunjuk kepada saya.

2) SETUP BAHASA (sekali sahaja, untuk BAHASA)
- src/videos/shared/lang.ts: tetapkan SCRIPT ("latin" untuk huruf Rumi; "kr" Korea, "jp" Jepun, "sc" Cina, "th" Thai,
  "ar" Arab/Jawi, "hi" Hindi). Ini menambah fon Noto yang betul.
- Narasi, teks hook, label, kapsyen, cop, end card, tajuk dan deskripsi YouTube ditulis dalam BAHASA, gaya cakap semula jadi
  (macam narator dokumentari asli, bukan terjemahan).
- Bahasa tanpa jarak (Jepun, Cina, Thai): letak jarak antara frasa pendek dalam script.txt (kapsyen dan cue dipecah ikut jarak).
- Suara: ElevenLabs eleven_multilingual_v2 (~30 bahasa). Pilih narator yang tenang, dalam, bunyi asli untuk BAHASA.
  Key dalam environment variable ELEVENLABS_API_KEY yang saya pasang sendiri; JANGAN SEKALI-KALI minta saya tampal key dalam chat.
  (Kalau ada connector/MCP ElevenLabs, boleh guna itu.)
- Sesuaikan rupa dengan TEMPAT: rumah, pakaian, kenderaan, pokok, papan tanda (generik, tiada jenama sebenar) dalam kit.ts dan cast.ts.

3) VAULT (Obsidian, pilihan tapi disyorkan)
- Guna vault/ dalam repo sebagai templat: "00 HOME - Channel HQ" (papan status), satu nota setiap video (skrip, sumber,
  senarai shot, cue, QA), "Lessons Learned & Mistakes", "Ideas Backlog", "Production Log & Costs". Kemas kini setiap kali habis kerja.

4) ALIRAN EPISOD (wajib: inilah yang buat hasilnya cantik)
a. Kaji 5 kisah BENAR dari TEMPAT, setiap satu sekurang-kurangnya 2 sumber dipercayai (berita, arkib, kenyataan rasmi). Saya pilih satu.
b. `python3 scripts/new_episode.py <N>` (salin horror24 sebagai templat + daftar komposisi).
c. Skrip: 9-11 baris, 40-50 saat. Baris 1 = hook. TIADA baris tempat/tarikh yang disebut (tempat dalam subtajuk hook,
   tarikh dalam label header). Baris 2 = pendedahan baru. Baris kedua akhir kembali ke imej pembuka. Baris akhir = soalan
   terbuka kepada penonton + "komen di bawah". Tulis ke audio-pipeline/horror<N>/voice/script.txt (satu baris satu ayat).
d. `python3 scripts/tts_elevenlabs.py horror<N>` → MP3 setiap baris. Dengar; ulang baris yang tak elok dengan `--only 3,7`.
e. Tetapkan jeda KEY dalam voice/build_voice.py (senyap 0.3-0.45 s sebelum baris penting), jalankan → voice.wav + words_global.json.
f. Tukar nama shot dan cue dalam make_timeline.py (cue = perkataan dalam narasi), jalankan → timeline.json.
   timeline.json = SATU-SATUNYA sumber masa untuk gambar DAN bunyi. Jangan taip masa dua kali.
g. Horror<N>.tsx: HookCard (≤ 8 perkataan, 2 baris, huruf × saiz × 0.62 ≤ 1000 px sebaris), LABELS, BEATS, set KEY,
   end card dengan CHANNEL. Tulis BRIEF.md macam horror24/BRIEF.md.
h. Lukis shot dalam scenesA.ts dan scenesB.ts; untuk build besar bahagi kepada 2 agent selari (satu fail seorang).
   Setiap agent render still QA pada frame cue (scripts/bridge-stills.mjs + scripts/sheet.py) dan baiki yang pelik.
   80+ butiran hidup setiap shot, 3 lapis parallax + kabus, gerakan eased, hash() deterministik (tiada random setiap frame).
   Frame 0 = imej BERGERAK yang kuat. Idea visual baru setiap 2-3 s. Shot `question` berakhir TEPAT pada frame 0 hook (loop).
i. Audio: audio/make_audio.py (ambien + SFX daripada timeline.json; bed -12 dB vs suara, SFX ≤ -6 dB, satu sting di akhir),
   salin mix.wav ke public/horror<N>_mix.wav.
j. Render: `npx remotion render src/index.tsx Horror<N> out/frames_horror<N> --sequence --image-format=jpeg --jpeg-quality=95 --scale=0.666666666667`
   kemudian `scripts/finish_horror<N>.sh` → MP4 master + telefon, -14 LUFS, true peak ≤ -1 dBFS. Tunjuk QA sheet sebelum upload.

5) PERATURAN KANDUNGAN (jangan sekali-kali langgar)
- Kisah BENAR sahaja, dengan sumber. Gaya dokumentari: "katanya", "didakwa", "dilaporkan". Jangan nyatakan perkara ghaib sebagai fakta.
- JANGAN SEKALI-KALI lukis hantu, makhluk atau wajah yang ghaib. Tunjuk ketiadaan sahaja: pintu kosong, cahaya, bunyi, reaksi.
- Hormati orang sebenar: jangan sebut nama atau tunjuk wajah kanak-kanak; jangan ejek mangsa, arwah atau agama.
  Jangan guna audio al-Quran atau azan sebagai SFX seram.
- Kualiti tidak pernah diturunkan untuk jimat masa atau token.

6) PENERBITAN
- Kalau ada connector YouTube/TikTok: sentiasa upload PRIVATE dulu (atau berjadual publishAt), tanda kandungan sintetik = ya,
  bukan untuk kanak-kanak, dan minta izin saya sebelum apa-apa jadi umum.
- Post setiap hari pada waktu perdana malam penonton anda. Balas komen dalam BAHASA.

7) MULA SEKARANG
Selepas setup, beri saya 5 idea kisah benar dari TEMPAT berserta sumber. Saya pilih satu; kamu bina sampai video sedia upload.
Jangan banyak tanya: buat keputusan sendiri bila ada pilihan lalai yang munasabah.
```

Tip: untuk niche lain (sejarah, misteri, sains), kekalkan bahagian 2, 4 dan 6, kemudian tulis semula bahagian 5.
