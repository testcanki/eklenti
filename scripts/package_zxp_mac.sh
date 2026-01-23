#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
mkdir -p "$DIST"

PACKAGE="$DIST/OfflineSubtitleGenerator-unsigned.zxp"
rm -f "$PACKAGE"

TMPDIR="$DIST/zxp_tmp"
rm -rf "$TMPDIR"
mkdir -p "$TMPDIR"

cp -R "$ROOT/CSXS" "$TMPDIR/CSXS"
cp "$ROOT/index.html" "$TMPDIR/index.html"
cp -R "$ROOT/css" "$TMPDIR/css"
cp -R "$ROOT/js" "$TMPDIR/js"
cp -R "$ROOT/jsx" "$TMPDIR/jsx"
cp -R "$ROOT/bin" "$TMPDIR/bin"
cp -R "$ROOT/models" "$TMPDIR/models"
cp -R "$ROOT/presets" "$TMPDIR/presets"

cd "$TMPDIR"
ditto -c -k --sequesterRsrc --keepParent . "$PACKAGE"

rm -rf "$TMPDIR"

echo "Created $PACKAGE"
