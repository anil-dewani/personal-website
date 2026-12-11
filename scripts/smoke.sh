#!/usr/bin/env bash
set -euo pipefail

BASE="${BASE_URL:-https://anildewani.com}"
UA="Mozilla/5.0 (compatible; anildewani-smoke/1.0)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

check_status() {
  local path="$1" expected="$2" code
  code="$(curl -sS -A "$UA" -o /dev/null -w '%{http_code}' --retry 5 --retry-delay 3 --max-time 20 "$BASE$path")"
  if [ "$code" != "$expected" ]; then
    echo "FAIL $path -> $code (expected $expected)" >&2
    exit 1
  fi
  echo "ok $path $code"
}

for path in / /photography/ /blog/ /blog/my-coding-philosophy/ /search/ /contact/ /robots.txt /sitemap.xml /_search/meta.json; do
  check_status "$path" 200
done
check_status /_headers 404
check_status /this-page-does-not-exist 404

# API guards; no email is sent.
check_api() {
  local method="$1" data="$2" expected="$3" code
  code="$(curl -sS -A "$UA" -o /dev/null -w '%{http_code}' -X "$method" \
    -H 'content-type: application/json' ${data:+--data "$data"} "$BASE/api/contact")"
  if [ "$code" != "$expected" ]; then
    echo "FAIL api $method -> $code (expected $expected)" >&2
    exit 1
  fi
}
check_api GET '' 405
check_api POST '{}' 400
check_api POST '{"name":"Smoke","email":"smoke@example.com","message":"smoke","turnstileToken":"XXXX.DUMMY.TOKEN.XXXX"}' 403
echo "ok api guards"

headers="$(curl -sSI -A "$UA" "$BASE/")"
for header in \
  'x-content-type-options: nosniff' \
  'x-frame-options: SAMEORIGIN' \
  'referrer-policy: strict-origin-when-cross-origin' \
  'permissions-policy: camera=(), microphone=(), geolocation=()' \
  'strict-transport-security:'; do
  if ! grep -qi "$header" <<<"$headers"; then
    echo "FAIL missing header: $header" >&2
    exit 1
  fi
done
echo "ok security headers"

curl -sS -A "$UA" "$BASE/photography/" -o "$TMP/photography.html"
python3 - "$TMP/photography.html" <<'PY'
import re
import sys

html = open(sys.argv[1]).read()
for title in ("Paraglyding Buddies", "Architectural Paradise"):
    match = re.search(r'<img[^>]*alt="' + re.escape(title) + r'"[^>]*>', html)
    assert match, f"missing card: {title}"
    width = int(re.search(r"width=(\d+)", match.group(0)).group(1))
    height = int(re.search(r"height=(\d+)", match.group(0)).group(1))
    assert height > width, f"{title} should be portrait: {width}x{height}"
print("ok photo orientation")
PY

echo "smoke ok"
