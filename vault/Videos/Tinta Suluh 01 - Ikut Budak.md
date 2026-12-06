---
tags: [video, horror, 2d, tinta-senter, kisah-benar, malay, sawit]
status: 📤 uploaded PRIVATE — 2026-11-23 (YouTube DgpSKiFcJE4)
composition: Horror4 (shorts-engine/src/videos/horror4/), 70.5 s, 1080x1920
voice: Shahrul – Resonant Documentary Narrator (3wAdeKitQJn7okqCfJjb), eleven_multilingual_v2, 2 takes, take 2 used; retimed (gaps capped + key silences) + tempo 1.17 → 67.5 s (audio-pipeline/horror4/voice/build_voice.py)
flow: ElevenLabs flow x9dE3OLP63Rn96URPLlv
---
# Tinta Suluh 01: "Ikut Budak" (KISAH BENAR)

## Sources (verified by reading the articles, 2026-11-23)
- Lobak Merah, 29/5/2026: https://lobakmerah.com/warga-emas-hilang-3-hari-dijumpai-dakwa-ikut-budak-sehingga-keletihan/ (quote, finder, route)
- AlHijrah News, 28/5/2026: https://alhijrahnews.com/selepas-tiga-hari-hilang-wanita-warga-emas-ditemukan-selamat/ (bomba commander statement)
- TheNews.com.my, 28/5/2026: https://thenews.com.my/berita-semasa/warga-emas-hilang-tiga-hari-ditemukan-selamat-di-kampung-seri-bunian/
- Malaysia Tribune, 26/5/2026: https://malaysiatribune.news/wanita-dari-kampung-seri-bunian-hilang-dalam-kebun-sawit/ (6 pm call, 2 sectors)
- Also reported (not fetched: blocked/paywalled): Harian Metro 29/5, Berita Harian, Buletin TV3, Malaysia Gazette 28/5.

## Facts used
Nathiah Selamat, 77 · walking home to Kampung Seri Bunian ~11 am, 26 May · reported missing in the oil-palm area of Kg Medan Sari · BBP Pontian Baru got the call at 6 pm (commander Mohd Khairul Anwar Ab Ghani) · SAR + villagers, estate split into 2 sectors · found 28 May 10.50 am by villagers, 2.4 km (radius, east of the PKTK) · finder: oil-palm worker at Parit Wakaf, Kg Tenggayon, Mohamed Suib Kamso, 50, heard "satu bunyi yang agak aneh" · she was "dalam kebingungan"; after water "dia beritahu berjalan bersama budak kecil tanpa henti sehingga terasa letih dan tertidur" · route believed across 3 estates: Kg Medan Sari → Kg Seri Bunian → Parit Wakaf, Tenggayon · Hospital Pontian.
- NOT used (unverified in the fetched text): K9 dogs, "8 firefighters".
- Not claimed as fact: the child. Script line: "Warga emas memang mudah hilang arah. Tapi itu kata Nathiah... dan tiada orang lain yang nampak budak itu."

## Script (narrator, BM)
Tiga hari dia hilang di kebun sawit... dan katanya, dia tak berjalan seorang diri. / Pontian, Johor. Dua puluh enam Mei. Seorang warga emas, Nathiah Selamat, tujuh puluh tujuh tahun, dalam perjalanan pulang ke rumahnya... di Kampung Seri Bunian. / Dia tak pernah sampai. / Pukul enam petang, bomba terima panggilan. Kebun sawit dibahagikan kepada dua sektor. Orang kampung turut sama mencari. / Malam pertama. Malam kedua. Tiada jejak. / Pagi hari ketiga, seorang pekerja kebun sawit di Parit Wakaf terdengar... satu bunyi yang aneh. / Dia jumpa Nathiah. Lemah. Bingung. Dua perpuluhan empat kilometer dari tempat dia hilang. / Selepas diberi air, Nathiah beritahu... dia berjalan bersama seorang budak kecil. Tanpa henti. Sampai letih... dan tertidur. / Laluannya dipercayai merentas tiga kebun sawit yang berbeza. / Warga emas memang mudah hilang arah. Tapi itu kata Nathiah... dan tiada orang lain yang nampak budak itu. / Kalau kau nampak budak kecil di kebun sawit waktu senja... jangan ikut dia.

## Shot list (timeline.json)
hook 0-5.45 · title 5.45-8.6 · village 8.6-16.9 · empty 16.9-18.45 · search 18.45-25.85 · nights 25.85-29.4 · sound 29.4-35.9 · found 35.9-41.6 · water 41.6-45.2 · memory 45.2-50.95 · route 50.95-54.65 · doubt 54.65-61.9 · dusk 61.9-67.45 · end 67.45-70.5 (smash 67.45).
Labels: NATHIAH SELAMAT, 77 · KAMPUNG SERI BUNIAN · 26 MEI 6.00 PTG · 2 SEKTOR · MALAM 1/2 · 28 MEI PAGI · DITEMUI 10.50 PAGI · 2.4 KM. Beats: LEMAH · BINGUNG · TANPA HENTI · HILANG ARAH? · BUDAK ITU?. End: JANGAN IKUT DIA · TINTA SULUH · sources.

## Audio (audio-pipeline/horror4/audio/make_audio.py)
Crickets gated by TL.crickets (stop dead on "satu bunyi" and "jangan") · footsteps from TL.walks (selipar on laterite; leaf litter + a faint second lighter set in the memory) · palm-frond wind · bomba lorry diesel idle + radio squelch · villagers murmur · frogs at night · dawn birds + rooster · the "strange sound" kept indistinct · breath from TL.breath · bottle cap + gulps · pen scratch on the map · heartbeat from TL.heart · ONE sting at the smash. Measured: bed -12.0 dB, SFX -15.4 dB, SFX peak 0.70× voice.

## Build log
- Contract files written by the lead (types.ts, kit.ts, cast.ts stubs, timeline.json, words.ts, Horror4.tsx, BRIEF.md); 4 parallel agents: cast, shots A (hook-empty), B (search-found), C (water-end).

## QA log
- Lead QA rounds on agent stills: fixed hook (Nathiah merging into trunk, empty ground), water (oversized trunk number in UI zone), memory (child too close), route (captions on cream paper), sound (egrek into label zone), child hair "crown", title card fully opaque, long stamps overflowing.
- Final lead check: one still per shot (out/horror4/lead/lead_sheet.jpg). QA sheet: out/qa_sheet_horror4.jpg.
- Render: 2115 frames @720p JPEG (resumed once after a container restart at frame 1049), ~65-75 min total; slowest shots sound/search.
- Finish: 1080x1920, 70.5 s, -14.0 LUFS, true peak -1.3 dBFS (needed +1.3 dB after the 0.70 limiter), phone 28 MB, master 120 MB. Only black = smash→end card (67.97-69.17), intended.

## Upload
- Title: "Tiga hari dia ikut 'budak' yang tiada siapa nampak… #kisahbenar #seram"
- Scheduled to go public 2026-11-24 20:30 MYT (publishAt 12:30Z), user asked for auto-publish at the best time. PRIVATE until then: https://youtu.be/DgpSKiFcJE4 (category 24, 15 tags, sources in description, containsSyntheticMedia=true, not made for kids). Public only with the user's OK.
