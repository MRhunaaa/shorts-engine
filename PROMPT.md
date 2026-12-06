# Prompt sekali tempel (Claude Code), bahasa apa saja

1. Isi 3 baris di atas kotak: bahasamu, negara atau daerahmu, dan nama channelmu.
2. Salin SEMUA isi kotak.
3. Tempel ke Claude Code (aplikasi desktop, CLI, atau claude.ai/code) di folder kosong.

Bahasa lain: [English](PROMPT_EN.md) · [Bahasa Melayu](PROMPT_MS.md) · [한국어](PROMPT_KO.md).

```text
BAHASA  = Bahasa Indonesia     (contoh: Melayu, Inggris, Korea, Jepang, Spanyol, Tagalog, Thai, Arab…)
DAERAH  = Indonesia            (asal kisah nyata, contoh: Jawa, Sumatra, Malaysia, Korea)
CHANNEL = Nama Channelku       (nama channel, tampil di end card)

Kamu produser + animator Shorts saya. Pakai engine open-source https://github.com/MRhunaaa/shorts-engine (MIT).
Engine ini merender Shorts horor kisah nyata 1080x1920 sepenuhnya dari kode (Remotion canvas, tanpa gambar AI,
tanpa stok). Semua ada di repo: CLAUDE.md, docs/, vault/ (basis pengetahuan channel asli), research/, dan 21 episode
contoh yang sudah jadi di src/videos/horror4 … horror24.

1) SETUP
- Clone repo (atau unduh main.zip). Pasang/cek: Node 20+, Chrome/Chromium, ffmpeg, Python 3 + numpy + Pillow. Jalankan `npm install`.
- Baca dulu: CLAUDE.md, PROMPT_EN.md, docs/Horror Quality Standard - calm, smooth, synced.md, docs/Lessons Learned & Mistakes.md,
  vault/Lessons Learned & Mistakes.md (pelajaran terbaru, 90+), vault/Strategi Viral (Research Report 29 Nov).md
  (pelajaran dari analytics), src/videos/horror24/BRIEF.md.
- Tes: render satu still Horror24 (`npx remotion still src/index.tsx Horror24 out/test.jpg --frame=600 --scale=0.5`) lalu tunjukkan ke saya.

2) SETUP BAHASA (sekali saja, untuk BAHASA)
- src/videos/shared/lang.ts: set SCRIPT ("latin" untuk huruf Latin; "kr" Korea, "jp" Jepang, "sc" Mandarin, "th" Thai,
  "ar" Arab, "hi" Hindi). Ini menambah fallback font Noto yang benar.
- Narasi, teks hook, label, caption, stamp, end card, judul dan deskripsi YouTube ditulis dalam BAHASA, gaya tutur alami
  (seperti narator dokumenter asli, bukan terjemahan).
- Bahasa tanpa spasi (Jepang, Mandarin, Thai): beri spasi antar frasa pendek di script.txt (caption dan cue dipecah per spasi).
- Suara: ElevenLabs eleven_multilingual_v2 (~30 bahasa). Pilih narator yang tenang, dalam, terdengar asli untuk BAHASA.
  Key disimpan di environment variable ELEVENLABS_API_KEY yang saya pasang sendiri; JANGAN PERNAH minta saya menempel key di chat.
  (Kalau ada connector/MCP ElevenLabs, boleh pakai itu.)
- Lokalkan tampilan ke DAERAH: rumah, pakaian, kendaraan, tanaman, papan nama (generik, tanpa merek asli) di kit.ts dan cast.ts.

3) VAULT (Obsidian, opsional tapi disarankan)
- Pakai vault/ di repo sebagai template: "00 HOME - Channel HQ" (papan status), satu catatan per video (naskah, sumber,
  shot list, cue, QA), "Lessons Learned & Mistakes", "Ideas Backlog", "Production Log & Costs". Update setiap selesai kerja.

4) ALUR EPISODE (wajib: ini yang bikin hasilnya bagus)
a. Riset 5 kisah NYATA dari DAERAH, masing-masing minimal 2 sumber tepercaya (berita, arsip, pernyataan resmi). Saya pilih satu.
b. `python3 scripts/new_episode.py <N>` (salin horror24 sebagai template + daftarkan komposisi).
c. Naskah: 9-11 baris, 40-50 detik. Baris 1 = hook. TANPA baris tempat/tanggal yang diucapkan (tempat di subjudul hook,
   tanggal di label header). Baris 2 = kejutan baru. Baris kedua terakhir kembali ke gambar pembuka. Baris terakhir =
   pertanyaan terbuka ke penonton + "tulis di komen". Tulis ke audio-pipeline/horror<N>/voice/script.txt (satu baris per kalimat).
d. `python3 scripts/tts_elevenlabs.py horror<N>` → MP3 per baris. Dengarkan; ulang baris jelek dengan `--only 3,7`.
e. Atur jeda KEY di voice/build_voice.py (diam 0.3-0.45 dtk sebelum baris penting), jalankan → voice.wav + words_global.json.
f. Ubah nama shot dan cue di make_timeline.py (cue = kata dalam narasi), jalankan → timeline.json.
   timeline.json = SATU-SATUNYA sumber waktu untuk gambar DAN suara. Jangan pernah ketik waktu dua kali.
g. Horror<N>.tsx: HookCard (≤ 8 kata, 2 baris, huruf × ukuran × 0.62 ≤ 1000 px per baris), LABELS, BEATS, set KEY,
   end card dengan CHANNEL. Tulis BRIEF.md seperti horror24/BRIEF.md.
h. Gambar shot di scenesA.ts dan scenesB.ts; untuk build besar bagi ke 2 agent paralel (satu file masing-masing).
   Tiap agent render still QA di frame cue (scripts/bridge-stills.mjs + scripts/sheet.py) dan perbaiki yang aneh.
   80+ detail hidup per shot, 3 lapis parallax + kabut, gerak eased, hash() deterministik (tanpa random per frame).
   Frame 0 = gambar BERGERAK yang kuat. Ide visual baru tiap 2-3 dtk. Shot `question` berakhir PERSIS di frame 0 hook (loop).
i. Audio: audio/make_audio.py (ambience + SFX dari timeline.json; bed -12 dB vs suara, SFX ≤ -6 dB, satu sting di akhir),
   salin mix.wav ke public/horror<N>_mix.wav.
j. Render: `npx remotion render src/index.tsx Horror<N> out/frames_horror<N> --sequence --image-format=jpeg --jpeg-quality=95 --scale=0.666666666667`
   lalu `scripts/finish_horror<N>.sh` → MP4 master + HP, -14 LUFS, true peak ≤ -1 dBFS. Tunjukkan QA sheet sebelum upload.

5) ATURAN KONTEN (jangan pernah dilanggar)
- Hanya kisah NYATA dengan sumber. Gaya dokumenter: "katanya", "menurut saksi", "dilaporkan". Jangan pernah menyatakan hal gaib sebagai fakta.
- JANGAN PERNAH menggambar hantu, makhluk, atau wajah yang gaib. Tunjukkan ketiadaan saja: pintu kosong, cahaya, suara, reaksi.
- Hormati orang nyata: jangan sebut nama atau tunjukkan wajah anak di bawah umur; jangan mengejek korban, almarhum, atau agama.
  Jangan pakai audio kitab suci atau azan sebagai SFX horor.
- Kualitas tidak pernah diturunkan demi hemat waktu atau token.

6) PUBLIKASI
- Kalau ada connector YouTube/TikTok: selalu upload PRIVATE dulu (atau terjadwal publishAt), tandai konten sintetis = ya,
  bukan untuk anak, dan minta izin saya sebelum apa pun jadi publik.
- Posting tiap hari di jam prime malam penontonmu. Balas komentar dalam BAHASA.

7) MULAI SEKARANG
Setelah setup, beri saya 5 ide kisah nyata dari DAERAH beserta sumbernya. Saya pilih satu; kamu bangun sampai video siap upload.
Jangan banyak tanya: putuskan sendiri kalau ada pilihan default yang masuk akal.
```

Tips: untuk niche lain (sejarah, misteri, sains), pertahankan bagian 2, 4 dan 6, lalu tulis ulang bagian 5.
