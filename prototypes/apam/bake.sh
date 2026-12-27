#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
mkdir -p frames
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export APAM_WORK="$tmp"
blender -b -t 8 --python-exit-code 1 -P scene.py
g++ render.cpp -o "$tmp/paint" -O3 -ffast-math -fopenmp -l:libwebp.so.7
"$tmp/paint" "$tmp" $(seq 0 159)
for i in $(seq 0 39); do
  set -- $(printf "$tmp/%03d.webp " $(seq $((4*i)) $((4*i+3))))
  magick montage "$@" -tile 2x2 -geometry +0+0 -strip -quality 85 "frames/$i.webp"
done
for key in 038 092 146; do
  magick "$tmp/$key.webp" -quality 88 "poster-$key.webp"
done
