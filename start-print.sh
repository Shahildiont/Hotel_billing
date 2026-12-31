#!/bin/sh
# Start Hotel Billing in Chrome or Edge with one-click printing.
# Chrome sends the receipt to the default printer without a dialog.
set -eu
cd "$(dirname "$0")"

PORT="${PORT:-3000}"
URL="http://localhost:$PORT/"
PROFILE="$HOME/.hotel-billing-print"

PYTHON=""
for candidate in python3 python; do
  if command -v "$candidate" >/dev/null 2>&1; then PYTHON="$candidate"; break; fi
done
if [ -z "$PYTHON" ]; then
  echo "Python 3 is needed. Install it from https://www.python.org/downloads/ and run this again."
  exit 1
fi

"$PYTHON" -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT INT TERM
sleep 1

BROWSER=""
for candidate in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge brave-browser; do
  if command -v "$candidate" >/dev/null 2>&1; then BROWSER="$(command -v "$candidate")"; break; fi
done
if [ -z "$BROWSER" ] && [ "$(uname -s)" = "Darwin" ]; then
  for candidate in \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" \
    "/Applications/Chromium.app/Contents/MacOS/Chromium"; do
    if [ -x "$candidate" ]; then BROWSER="$candidate"; break; fi
  done
fi

if [ -n "$BROWSER" ]; then
  echo "Opening $URL in $BROWSER."
  echo "Receipts go to the default printer. Close the window to stop the server."
  "$BROWSER" --kiosk-printing --user-data-dir="$PROFILE" --app="$URL"
else
  echo "Chrome or Edge was not found. Opening $URL in the default browser."
  echo "Pick your printer in the print dialog. Press Ctrl+C here to stop the server."
  if [ "$(uname -s)" = "Darwin" ]; then open "$URL"; else xdg-open "$URL"; fi
  wait "$SERVER_PID"
fi
