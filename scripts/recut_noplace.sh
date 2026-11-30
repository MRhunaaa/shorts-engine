#!/bin/bash
# Re-cut: remove the spoken place/date shot (retention drop at 5-10 s). usage: recut_noplace.sh NAME A B
# A = end of hook (hard cut), B = end of place shot (dissolve midpoint, dark). Output: out/NAME_v2_{master,phone}.mp4
set -e; N=$1; A=$2; B=$3; cd "$(dirname "$0")/.."
FO=$(python3 -c "print(round($A-0.18,3))")
ffmpeg -hide_banner -loglevel error -y -i out/${N}_master.mp4 -filter_complex "\
[0:v]trim=0:$A,setpts=PTS-STARTPTS,fade=t=out:st=$FO:d=0.18[v0];\
[0:v]trim=start=$B,setpts=PTS-STARTPTS[v1];\
[0:a]atrim=0:$A,asetpts=PTS-STARTPTS,afade=t=out:st=$FO:d=0.18[a0];\
[0:a]atrim=start=$B,asetpts=PTS-STARTPTS,afade=t=in:d=0.12[a1];\
[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a0c];[a0c]alimiter=limit=0.84:attack=0.5:release=60:level=false[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/${N}_v2_master.mp4
ffmpeg -hide_banner -loglevel error -y -i out/${N}_v2_master.mp4 -c:v libx264 -preset medium -b:v 3300k -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -c:a copy -movflags +faststart out/${N}_v2_phone.mp4
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/${N}_v2_phone.mp4)
l=$(ffmpeg -hide_banner -nostats -i out/${N}_v2_phone.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2 | tr -s ' ' | tr '\n' ' ')
echo "$N v2: ${d}s $l"
