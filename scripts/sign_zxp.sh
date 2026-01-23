#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
UNSIGNED="$DIST/OfflineSubtitleGenerator-unsigned.zxp"
SIGNED="$DIST/OfflineSubtitleGenerator-signed.zxp"

if [ ! -f "$UNSIGNED" ]; then
  echo "Unsigned package not found. Run package_zxp_mac.sh first."
  exit 1
fi

if [ $# -lt 2 ]; then
  echo "Usage: sign_zxp.sh /path/to/certificate.p12 password"
  exit 1
fi

CERT="$1"
PASS="$2"

ZXPSIGN="/Applications/Adobe Extension Manager CC/ZXPSignCmd"
if [ ! -f "$ZXPSIGN" ]; then
  echo "ZXPSignCmd not found at $ZXPSIGN"
  exit 1
fi

"$ZXPSIGN" -sign "$UNSIGNED" "$SIGNED" "$CERT" "$PASS"
