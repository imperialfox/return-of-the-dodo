#!/bin/sh
# Turn recordings into what the game streams: even loudness, then 20-second pieces that overlap a little.
# scripts/cut-music.sh <folder with choclo.mp3, symphony.mp3, concerto.mp3, swan.mp3, cygnets.mp3> <folder to fill, usually recordings/music>
# Pieces, because a phone cannot hold a whole movement unpacked, and because Safari will not play long files from every server.
set -e
from=$1; to=$2; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
[ -d "$from" ] && [ -n "$to" ] || { sed -n 3p "$0"; exit 1; }
mkdir -p "$to"; rm -f "$to"/*.mp3 "$to/list.json"
# PART and LAP must match web/tunes.js.
PART=20; LAP=0.4
quiet='-hide_banner -nostats -v error -y'
one() {
  n=$1; shape=$2
  # Drop the silence at both ends and even out the loudest and quietest passages a little, so the quiet ones survive a phone's speaker.
  ffmpeg $quiet -i "$from/$n.mp3" -map 0:a -af "silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse$shape" -ar 48000 "$tmp/$n.wav"
  i=$(ffmpeg -hide_banner -nostats -i "$tmp/$n.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/ { print $2 }' | tail -1)
  up=$(awk "BEGIN { print -20 - ($i) }")
  ffmpeg $quiet -i "$tmp/$n.wav" -af "volume=${up}dB,alimiter=limit=0.89:level=false" "$tmp/$n.even.wav"
  len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/$n.even.wav")
  parts=$(awk "BEGIN { n = $len / $PART; print (n > int(n)) ? int(n) + 1 : n }")
  k=0; while [ $k -lt "$parts" ]; do
    ffmpeg $quiet -ss $((k * PART)) -t "$(awk "BEGIN { print $PART + $LAP }")" -i "$tmp/$n.even.wav" -map_metadata -1 -c:a libmp3lame -b:a 112k "$to/$n-$k.mp3"
    k=$((k + 1))
  done
  echo "\"$n\": [$parts, $len]" > "$tmp/$n.row"
}
one choclo '' & a=$!
one symphony ',acompressor=threshold=-32dB:ratio=1.8:attack=60:release=900' & b=$!
one concerto '' & c=$!
one swan ',acompressor=threshold=-34dB:ratio=2:attack=60:release=900' & d=$!
one cygnets '' & e=$!
for p in $a $b $c $d $e; do wait $p; done
{ echo '{'; for n in choclo symphony concerto swan; do echo "  $(cat "$tmp/$n.row"),"; done; echo "  $(cat "$tmp/cygnets.row")"; echo '}'; } > "$to/list.json"
cat "$to/list.json"
