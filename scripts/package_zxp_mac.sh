#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="$ROOT/dist"
ZXP_OUT="$OUT_DIR/OfflineCaptions.zxp"

mkdir -p "$OUT_DIR"

if [ -z "${ZXPSIGNCMD:-}" ]; then
  echo "[ERROR] ZXPSIGNCMD environment variable is not set."
  echo "Set ZXPSIGNCMD to the full path of ZXPSignCmd."
  exit 1
fi

if [ -z "${ZXP_CERT:-}" ]; then
  echo "[ERROR] ZXP_CERT environment variable is not set."
  echo "Set ZXP_CERT to the full path of your .p12 certificate."
  exit 1
fi

if [ -z "${ZXP_PASS:-}" ]; then
  echo "[ERROR] ZXP_PASS environment variable is not set."
  echo "Set ZXP_PASS to your certificate password."
  exit 1
fi

"$ZXPSIGNCMD" -sign "$ROOT" "$ZXP_OUT" "$ZXP_CERT" "$ZXP_PASS"

echo "[OK] ZXP package created at $ZXP_OUT"
