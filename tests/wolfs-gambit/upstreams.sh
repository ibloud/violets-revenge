#!/usr/bin/env bash
set -euo pipefail

dest="${1:?Pass a temporary destination directory}"
mkdir -p "$dest"
cd "$dest"
endpoint=https://api.tangled.org/xrpc/org.tangled.temp.git.getArchive

fetch() {
  local prefix="$1" did="$2" commit="$3" sha256="$4"
  curl --fail --silent --show-error --location --retry 3 --max-time 60 --get "$endpoint" \
    --data-urlencode "repo=did:plc:$did" --data-urlencode "ref=$commit" \
    --data-urlencode "format=zip" --data-urlencode "prefix=$prefix" -o "$prefix.zip"
  printf '%s  %s.zip\n' "$sha256" "$prefix" | sha256sum --check
  unzip -oq "$prefix.zip"
}

fetch game-host-kit-main kzl3esroggaeedwi5baurn6t 9c59c1c8ec41f457cef42952575377dcbb7bf37e \
  eb56a86077f0157a06313029ebb32067fce43475312a9c01cb2d3b12cb6b36e8
fetch dasl-tiles-main eq6xmebmgx3si2s3icwayfbx a0a70260b1003a9a86ed9ca7ae273905e8a2e359 \
  8795d1b891988cc3384367bc028956446d676544963d8418969fd4657432c1e3
