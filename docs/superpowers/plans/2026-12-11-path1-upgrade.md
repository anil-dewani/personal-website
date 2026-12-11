# Path 1 Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the committed `22a5881` baseline onto the current Hugo/Cloudflare toolchain, fix the confirmed site defects, and harden the GitHub Actions → Cloudflare Workers static-assets deployment.

**Architecture:** Keep the existing Hugo site and Workers static-assets layout. Update only configuration, templates, static deployment files, and CI workflows; no visual redesign and no content rewrites. Build with Hugo 0.172.0 standard, deploy the generated `personal-website/public/` directory with Wrangler 4.173.1.

**Tech Stack:** Hugo 0.172.0, Cloudflare Workers static assets, Wrangler 4.173.1, GitHub Actions, Tabler UI (unchanged).

**Spec:** `docs/superpowers/specs/2026-12-11-path1-upgrade-design.md`

## Global Constraints

- Work from commit `22a5881` in this worktree. Do **not** modify or commit the primary worktree at `~/Code/hugo-projects/personal-website`.
- Hugo version: `0.172.0`, standard edition. Never set `extended: true`.
- Action pins: `actions/checkout@v7.0.1`, `peaceiris/actions-hugo@v3.3.0`, `cloudflare/wrangler-action@v4.1.3`, `wranglerVersion: "4.173.1"`.
- Keep the route `anildewani.com/*`, `workers_dev = false`, and `not_found_handling = "404-page"` unchanged.
- No CSP, no Tabler upgrade, no image pipeline, no search, no analytics/contact-form work.
- New static deployment files live in `personal-website/static/` so Hugo emits them into `public/`.
- Use `en-US` for the Hugo locale.

## Review Focus

- **Hugo download failure:** leaving `extended: true` or a non-existent version makes `actions-hugo` fail before the build. Test: the deploy workflow contains `hugo-version: "0.172.0"` and no `extended:` key.
- **Broken stylesheet:** the site must link `/css/small-alerts.css`, not `/static/css/...`. Test: built home page contains the correct href and the file exists at `public/css/small-alerts.css`.
- **Photography fallback:** a type typo silently uses `_default/list.html`. Test: built `public/photography/index.html` contains `Canon 7D`.
- **Disqus identifiers:** changing the heading to `.Title` must not change existing thread IDs. Test: built published post contains `this.page.identifier = "my-code-development-philosophy"`.
- **Deployment files:** `_headers`, `.assetsignore`, and `robots.txt` must be present in the build output. Test: all three files exist in the temp output and `.assetsignore` lists `_headers` and `_redirects`.
- **Workflow syntax:** a YAML typo blocks deploys. Test: every `.github/workflows/*.yml` parses with PyYAML.
- **Dry-run auth ambiguity:** `wrangler deploy --dry-run` may require Cloudflare auth. Test: record whether it validated the config or stopped for auth; do not treat an auth prompt as a config failure.

---

### Task 1: Fix site correctness and Hugo deprecations

**Files:**
- Modify: `personal-website/content/photography/_index.md`
- Modify: `personal-website/layouts/partials/head/head-tags.html`
- Modify: `personal-website/config.toml`
- Modify: `personal-website/layouts/_default/single.html`

**Interfaces:**
- Consumes: nothing.
- Produces: a clean Hugo build with no deprecation warnings and correct photography/CSS/Disqus output.

- [ ] **Step 1: Confirm the current defects exist**

Run from the repository root:

```bash
grep -n 'type: "photograpy"' personal-website/content/photography/_index.md
grep -n '/static/css/small-alerts.css' personal-website/layouts/partials/head/head-tags.html
grep -n 'languageCode' personal-website/config.toml
grep -n '\.Params\.title' personal-website/layouts/_default/single.html
```

Expected: each command finds at least one match.

- [ ] **Step 2: Apply the four edits**

- In `content/photography/_index.md`, change `type: "photograpy"` to `type: "photography"`.
- In `layouts/partials/head/head-tags.html`, change `href="/static/css/small-alerts.css"` to `href="/css/small-alerts.css"`.
- In `config.toml`, change `languageCode = 'en-us'` to `locale = 'en-US'`.
- In `layouts/_default/single.html`, change both occurrences:
  - `<h1> {{ .Params.title }} </h1>` → `<h1> {{ .Title }} </h1>`
  - `this.page.identifier = "{{ .Params.title | urlize }}";` → `this.page.identifier = "{{ .Title | urlize }}";`

- [ ] **Step 3: Verify the defects are gone**

```bash
! grep -rn 'photograpy' personal-website/content/photography/_index.md
! grep -rn '/static/css/small-alerts.css' personal-website/layouts
! grep -rn 'languageCode' personal-website/config.toml
! grep -rn '\.Params\.title' personal-website/layouts
```

Expected: all commands exit 0 (no matches).

- [ ] **Step 4: Build and assert the output**

```bash
OUT="$TMPDIR/path1-build-task1"
rm -rf "$OUT"
cd personal-website
hugo --minify --gc -d "$OUT" 2>&1 | tee "$TMPDIR/path1-build-task1.log"
! grep -i 'deprecated' "$TMPDIR/path1-build-task1.log"
grep -q 'Canon 7D' "$OUT/photography/index.html"
grep -q 'href="/css/small-alerts.css"' "$OUT/index.html"
test -f "$OUT/css/small-alerts.css"
grep -q 'page.identifier="my-code-development-philosophy"' "$OUT/blog/my-coding-philosophy/index.html"
```

Expected: build exits 0; no `deprecated` line; all greps and `test` succeed.

- [ ] **Step 5: Commit**

```bash
git add personal-website/content/photography/_index.md \
  personal-website/layouts/partials/head/head-tags.html \
  personal-website/config.toml \
  personal-website/layouts/_default/single.html
git commit -m "fix: correct photography layout, stylesheet path, and Hugo deprecations"
```

### Task 2: Add deployment files, Cloudflare config, and docs

**Files:**
- Create: `personal-website/static/robots.txt`
- Create: `personal-website/static/_headers`
- Create: `personal-website/static/.assetsignore`
- Modify: `wrangler.toml`
- Modify: `.gitignore`
- Modify: `README.md`

**Interfaces:**
- Consumes: Hugo build output from Task 1.
- Produces: emitted `public/robots.txt`, `public/_headers`, `public/.assetsignore`; updated compatibility date; current README.

- [ ] **Step 1: Create the three static deployment files**

`personal-website/static/robots.txt`:

```text
User-agent: *
Allow: /

Sitemap: https://anildewani.com/sitemap.xml
```

`personal-website/static/_headers`:

```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
```

`personal-website/static/.assetsignore`:

```text
_headers
_redirects
```

- [ ] **Step 2: Update Wrangler and Git ignore**

- In `wrangler.toml`, change `compatibility_date = "2026-09-07"` to `compatibility_date = "2026-12-11"`.
- Append to `.gitignore`:

```text
### Wrangler ###
.wrangler/
```

- [ ] **Step 3: Rewrite `README.md`**

````markdown
# Personal Website

Personal portfolio, blog, and photography gallery, built with Hugo and deployed as
Cloudflare Workers static assets.

## Stack

- Hugo 0.172.0 (standard edition)
- Tabler UI kit (loaded from CDN)
- Cloudflare Workers static assets
- GitHub Actions for CI/CD

## Structure

- `personal-website/` — Hugo site (content, layouts, static assets)
- `wrangler.toml` — Workers static-assets configuration
- `.github/workflows/deploy.yml` — build + deploy on push to `main`
- `.github/workflows/build.yml` — build-only check for pull requests

## Local development

```bash
cd personal-website
hugo server
```

Build production output:

```bash
cd personal-website
hugo --minify
```

The output is written to `personal-website/public/`.

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which builds the site with
Hugo and deploys `personal-website/public/` with Wrangler.

Required repository secret:

- `CF_API_TOKEN` — Cloudflare API token with **Account → Workers Scripts:Edit**,
  **Zone → Zone:Read**, and **Zone → Workers Routes:Edit** (the **Edit Cloudflare
  Workers** template covers these).

## License

MIT — see `LICENSE.md`.
````

- [ ] **Step 4: Verify the files and config**

```bash
OUT="$TMPDIR/path1-build-task2"
rm -rf "$OUT"
cd personal-website && hugo --minify --gc -d "$OUT"
test -f "$OUT/robots.txt"
test -f "$OUT/_headers"
test -f "$OUT/.assetsignore"
grep -q 'Sitemap: https://anildewani.com/sitemap.xml' "$OUT/robots.txt"
grep -q 'X-Content-Type-Options: nosniff' "$OUT/_headers"
grep -q '^_headers$' "$OUT/.assetsignore"
grep -q '^_redirects$' "$OUT/.assetsignore"
cd ..
python3 - <<'PY'
import tomllib
with open('wrangler.toml', 'rb') as f:
    cfg = tomllib.load(f)
assert cfg['compatibility_date'] == '2026-12-11'
assert cfg['assets']['not_found_handling'] == '404-page'
assert cfg['assets']['directory'] == './personal-website/public'
print('wrangler config ok')
PY
```

Expected: build exits 0; every `test`/`grep` succeeds; `wrangler config ok`.

- [ ] **Step 5: Commit**

```bash
git add personal-website/static/robots.txt personal-website/static/_headers \
  personal-website/static/.assetsignore wrangler.toml .gitignore README.md
git commit -m "chore: add Cloudflare headers/robots, bump compatibility date, refresh docs"
```

### Task 3: Upgrade GitHub Actions workflows

**Files:**
- Modify: `.github/workflows/deploy.yml`
- Create: `.github/workflows/build.yml`

**Interfaces:**
- Consumes: the verified Hugo build and Wrangler config from Tasks 1–2.
- Produces: a deploy workflow using current action versions and a PR build workflow.

- [ ] **Step 1: Replace `.github/workflows/deploy.yml`**

```yaml
name: Deploy

on:
  push:
    branches:
      - main

permissions:
  contents: read

concurrency:
  group: deploy-production
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    name: Deploy
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7.0.1

      - name: Setup Hugo
        uses: peaceiris/actions-hugo@v3.3.0
        with:
          hugo-version: "0.172.0"

      - name: Build
        working-directory: ./personal-website
        run: hugo --minify --gc

      - name: Publish to Cloudflare
        uses: cloudflare/wrangler-action@v4.1.3
        with:
          apiToken: ${{ secrets.CF_API_TOKEN }}
          wranglerVersion: "4.173.1"
          command: deploy
```

- [ ] **Step 2: Create `.github/workflows/build.yml`**

```yaml
name: Build

on:
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    name: Build
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7.0.1

      - name: Setup Hugo
        uses: peaceiris/actions-hugo@v3.3.0
        with:
          hugo-version: "0.172.0"

      - name: Build
        working-directory: ./personal-website
        run: hugo --minify --gc
```

- [ ] **Step 3: Validate YAML and the pinned values**

```bash
python3 - <<'PY'
import glob, yaml
for path in glob.glob('.github/workflows/*.yml'):
    with open(path) as f:
        yaml.safe_load(f)
print('yaml ok')
PY
grep -q 'hugo-version: "0.172.0"' .github/workflows/deploy.yml
! grep -q 'extended:' .github/workflows/deploy.yml
grep -q 'actions/checkout@v7.0.1' .github/workflows/deploy.yml
grep -q 'peaceiris/actions-hugo@v3.3.0' .github/workflows/deploy.yml
grep -q 'cloudflare/wrangler-action@v4.1.3' .github/workflows/deploy.yml
grep -q 'wranglerVersion: "4.173.1"' .github/workflows/deploy.yml
grep -q 'pull_request:' .github/workflows/build.yml
```

Expected: `yaml ok`; every `grep` succeeds; the `extended:` check finds nothing.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy.yml .github/workflows/build.yml
git commit -m "ci: upgrade Hugo/Wrangler actions and add pull-request build"
```

### Task 4: Full verification and publish

**Files:**
- Verify: all changed files.
- Commit: `docs/superpowers/specs/2026-12-11-path1-upgrade-design.md`, `docs/superpowers/plans/2026-12-11-path1-upgrade.md`.

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: a clean build, validated Wrangler config (best effort), and an updated `origin/main`.

- [ ] **Step 1: Clean production build**

```bash
OUT="$TMPDIR/path1-final"
rm -rf "$OUT"
cd personal-website
hugo --minify --gc -d "$OUT" 2>&1 | tee "$TMPDIR/path1-final.log"
! grep -i 'deprecated' "$TMPDIR/path1-final.log"
test -f "$OUT/index.html"
test -f "$OUT/404.html"
test -f "$OUT/sitemap.xml"
test -f "$OUT/robots.txt"
test -f "$OUT/_headers"
test -f "$OUT/.assetsignore"
```

Expected: exit 0; no `deprecated`; all files exist.

- [ ] **Step 2: Validate with Wrangler dry-run (best effort)**

```bash
cd /Users/nirakar/.local/share/opencode/worktree/f99616/quick-pixel
npx -y wrangler@4.173.1 deploy --dry-run 2>&1 | tee "$TMPDIR/path1-wrangler-dryrun.log"
```

Expected: Wrangler prints a dry-run summary. If it stops for authentication, record that
in the final report and rely on the GitHub Actions run for the authoritative check.

- [ ] **Step 3: Review the working tree**

```bash
git status --short
git diff --stat
```

Expected: only the files listed in the spec plus the design doc and this plan are changed;
the primary worktree is untouched.

- [ ] **Step 4: Commit the design doc and plan**

```bash
git add docs/superpowers/specs/2026-12-11-path1-upgrade-design.md \
  docs/superpowers/plans/2026-12-11-path1-upgrade.md
git commit -m "docs: record Path 1 design and implementation plan"
```

- [ ] **Step 5: Publish to GitHub**

```bash
git push origin HEAD:main
```

Expected: the push succeeds and `origin/main` advances past `22a5881` by six commits: the
two existing local commits plus the four Path 1 commits (Tasks 1–4).

- [ ] **Step 6: Report**

Report the pushed commit SHA, the dry-run outcome, the build result, and a short list of
what changed. State clearly that the primary worktree WIP was not modified and will need
to be rebased or merged separately.
