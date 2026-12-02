#!/bin/bash
# Render a film in chunks (each its own mp4, skipped if already done), then join them losslessly.
# Survives a restart: run it again and it picks up at the first missing chunk.
#   scripts/chunks.sh <id> <name> <total frames> <chunk size> [extra render args]
id=$1; name=$2; total=$3; size=$4; shift 4
dir=out/chunks_$name; mkdir -p "$dir"
for ((f=0; f<total; f+=size)); do
  t=$((f+size-1)); ((t>=total)) && t=$((total-1))
  part=$(printf "%s/part_%05d" "$dir" "$f")
  [ -s "$part.mp4" ] && continue
  echo "chunk $f-$t"
  GL=swangle node scripts/render.mjs --id "$id" --name "../$(basename "$dir")/$(basename "$part")" --from $f --to $t "$@" 2>&1 | grep -v "already non-indexed" | tail -2
  rm -rf /tmp/remotion-webpack-bundle-* 2>/dev/null  # each chunk bundles again (~90 MB): clear them, the disk is small
done
ls "$dir"/part_*.mp4 | sed "s#^#file '$PWD/#; s#\$#'#" > "$dir/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$dir/list.txt" -c copy "out/${id,,}/$name.mp4" && echo "joined out/${id,,}/$name.mp4"
