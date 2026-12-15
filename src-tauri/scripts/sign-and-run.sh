#!/bin/sh
# Cargo "runner" for `tauri dev` on macOS.
#
# Why: the dev binary is rebuilt (and so re-signed ad-hoc with a new hash) on every change, so macOS
# treats it as a different app and asks again for Keychain access at every launch. Signing it with the
# SAME identity each time lets "Always Allow" stick.
#
# Opt-in: put the NAME of a code-signing certificate from your login keychain in
#   src-tauri/.sign-identity      (or export LG_SIGN_IDENTITY=...)
# Without it the binary just runs as before.
BIN="$1"
shift

if [ "$(uname)" = "Darwin" ]; then
  DIR="$(cd "$(dirname "$0")/.." && pwd)"
  IDENTITY="${LG_SIGN_IDENTITY:-}"
  if [ -z "$IDENTITY" ] && [ -f "$DIR/.sign-identity" ]; then
    IDENTITY="$(head -n 1 "$DIR/.sign-identity")"
  fi
  if [ -n "$IDENTITY" ]; then
    codesign --force --sign "$IDENTITY" --identifier dev.roost.app "$BIN" >/dev/null 2>&1 \
      || echo "sign-and-run: codesign with '$IDENTITY' failed; running unsigned" >&2
  fi
fi

exec "$BIN" "$@"
