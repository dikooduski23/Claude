#!/bin/bash
# chunks.sh, but starting at frame <from> with its own chunk size, and checking each finished part's frame count
# (a part cut off by an environment restart is deleted and rendered again). Join with the parts already there.
#   scripts/chunks_from.sh <id> <name> <total> <from> <size> [render args]
id=$1; name=$2; total=$3; from=$4; size=$5; shift 5
dir=out/chunks_$name; mkdir -p "$dir"
for ((f=from; f<total; f+=size)); do
  t=$((f+size-1)); ((t>=total)) && t=$((total-1))
  part=$(printf "%s/part_%05d" "$dir" "$f")
  if [ -s "$part.mp4" ]; then
    n=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 "$part.mp4" 2>/dev/null | tr -d ", ")
    [ "$n" = "$((t-f+1))" ] && continue
    echo "part $f has $n frames, re-rendering"; rm -f "$part.mp4"
  fi
  echo "chunk $f-$t"
  GL=swangle node scripts/render.mjs --id "$id" --name "../$(basename "$dir")/$(basename "$part")" --from $f --to $t "$@" 2>&1 | grep -v "already non-indexed" | tail -2
  rm -rf /tmp/remotion-webpack-bundle-* 2>/dev/null
done
ls "$dir"/part_*.mp4 | sed "s#^#file '$PWD/#; s#\$#'#" > "$dir/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$dir/list.txt" -c copy "out/${id,,}/$name.mp4" && echo "joined out/${id,,}/$name.mp4"
