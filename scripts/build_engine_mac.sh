#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../engine" && pwd)"
BUILD_DIR="$ROOT/build-mac"

if [ ! -d "$ROOT/whisper.cpp" ]; then
  echo "whisper.cpp submodule missing. Run: git submodule update --init --recursive"
  exit 1
fi

cmake -S "$ROOT" -B "$BUILD_DIR" -DCMAKE_BUILD_TYPE=Release
cmake --build "$BUILD_DIR" --config Release

mkdir -p "$(cd "$(dirname "$0")/.." && pwd)/bin/mac"
cp "$BUILD_DIR/engine" "$(cd "$(dirname "$0")/.." && pwd)/bin/mac/engine"
chmod +x "$(cd "$(dirname "$0")/.." && pwd)/bin/mac/engine"
