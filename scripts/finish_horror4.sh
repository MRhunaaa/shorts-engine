#!/usr/bin/env bash
# Horror 04 Ikut Budak (Tinta Suluh 01), Linux version of finish_horror3.ps1:
# 720x1280 JPEG frames -> lanczos upscale to 1080x1920 -> mux with mix.wav -> ONE linear gain to -14 LUFS + limiter (true peak <= -1 dBFS after AAC)
# -> master MP4 + phone copy (< 30 MB) + QA (loudness, peak, black frames, contact sheet).
set -euo pipefail
cd "$(dirname "$0")/.."
FR=out/frames_horror4; MIX=audio-pipeline/horror4/audio/mix.wav; OUT=out/IkutBudak
n=$(ls $FR/*.jpeg | wc -l); echo "frames: $n"
first=$(ls $FR/*.jpeg | sort | head -1); base=$(basename "$first"); digits=$(echo "$base" | grep -oE '[0-9]+\.jpeg$' | grep -oE '[0-9]+' | awk '{print length}')
prefix=${base%%[0-9]*.jpeg}; pat="$FR/${prefix}%0${digits}d.jpeg"; start=$(echo "$base" | grep -oE '[0-9]+\.jpeg$' | grep -oE '[0-9]+' | sed 's/^0*//'); start=${start:-0}
I=$(ffmpeg -hide_banner -i $MIX -af loudnorm=I=-14:TP=-1:print_format=json -f null - 2>&1 | grep '"input_i"' | grep -oE '\-?[0-9.]+')
gain=$(python3 -c "print(round(-14 - ($I), 2))"); echo "mix $I LUFS -> gain $gain dB"
ffmpeg -hide_banner -loglevel error -y -framerate 30 -start_number $start -i "$pat" -i $MIX -map 0:v:0 -map 1:a:0 \
  -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
  -af "volume=${gain}dB,alimiter=limit=0.70:attack=0.5:release=60:level=false" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart ${OUT}_master.mp4
ffmpeg -hide_banner -loglevel error -y -i ${OUT}_master.mp4 -c:v libx264 -preset medium -b:v 3300k -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -c:a copy -movflags +faststart ${OUT}_phone.mp4
for f in ${OUT}_master.mp4 ${OUT}_phone.mp4; do
  echo "== $f  $(du -m $f | cut -f1) MB"; ffprobe -v error -show_entries format=duration:stream=width,height -of compact $f
  ffmpeg -hide_banner -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2 | tr -s ' ' | paste -sd'|'
done
ffmpeg -hide_banner -i ${OUT}_phone.mp4 -vf "blackdetect=d=0.5:pix_th=0.06" -an -f null - 2>&1 | grep black_start || true
ffmpeg -hide_banner -loglevel error -y -i ${OUT}_phone.mp4 -vf "fps=1/3,scale=216:-1,tile=12x2" -frames:v 1 out/qa_sheet_horror4.jpg
echo done
