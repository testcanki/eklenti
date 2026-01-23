#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENGINE_DIR="$ROOT/engine"
WHISPER_DIR="$ENGINE_DIR/third_party/whisper.cpp"

if [ ! -d "$WHISPER_DIR" ]; then
  echo "[INFO] Cloning whisper.cpp..."
  git clone https://github.com/ggerganov/whisper.cpp "$WHISPER_DIR"
fi

cmake -S "$ENGINE_DIR" -B "$ENGINE_DIR/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$ENGINE_DIR/build" --config Release

mkdir -p "$ROOT/bin/mac"
cp "$ENGINE_DIR/build/engine" "$ROOT/bin/mac/engine"
chmod +x "$ROOT/bin/mac/engine"

echo "[OK] Engine build complete."
