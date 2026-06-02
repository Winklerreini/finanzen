#!/bin/bash
set -e

OUT="ClearLedger-local.zip"

echo ""
echo "  Packe ClearLedger für lokale Installation..."
echo ""

# Remove old zip if exists
rm -f "$OUT"

# Pack everything needed, excluding node_modules, dist, .git etc.
zip -r "$OUT" . \
  --exclude "*.git*" \
  --exclude "*/node_modules/*" \
  --exclude "*/dist/*" \
  --exclude "*/.cache/*" \
  --exclude "*/build/*" \
  --exclude "*.replit-artifact*" \
  --exclude "*.local/*" \
  --exclude "*/attached_assets/*" \
  --exclude "*.zip" \
  --exclude "*pnpm-debug.log*" \
  -q

SIZE=$(du -sh "$OUT" | cut -f1)

echo "  Fertig! Datei: $OUT ($SIZE)"
echo ""
echo "  Nächste Schritte:"
echo "  1. Im Replit-Dateibaum links auf '$OUT' rechtsklicken → 'Download'"
echo "  2. ZIP entpacken"
echo "  3. Docker Desktop starten"
echo "  4. start-clearledger.bat doppelklicken"
echo ""
