#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE="$ROOT/personal-website"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

cd "$SITE"
hugo --minify --gc >/dev/null

npx -y purgecss@6 \
  --css assets/vendor/tabler/tabler.full.css \
  --content 'public/**/*.html' 'layouts/**/*.html' 'assets/js/*.js' 'content/**/*.md' \
  --safelist \
    text-danger text-success show fw-bold small list-group-item-action \
    is-invalid is-valid btn-loading collapsing active disabled \
  --output "$OUT" >/dev/null

mv "$OUT/tabler.full.css" assets/vendor/tabler/tabler.min.css
echo "Purged Tabler CSS written to personal-website/assets/vendor/tabler/tabler.min.css"
