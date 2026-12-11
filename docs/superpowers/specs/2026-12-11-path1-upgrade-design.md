# Path 1 — Toolchain & Correctness Upgrade

Date: 2026-12-11
Status: Proposed
Baseline: commit `22a5881` (local `main`, 2 commits ahead of `origin/main`)

## Intent

Bring the committed baseline onto the current Hugo and Cloudflare toolchain, fix the
confirmed defects found during recon, and harden the GitHub Actions → Cloudflare Workers
deployment. Do **not** touch the uncommitted rewrite in the primary worktree
(`~/Code/hugo-projects/personal-website`); it is a separate line of work.

## Goals

1. **CI toolchain to current releases**
   - Hugo `0.172.0`, standard edition (Hugo 0.170+ no longer publishes `extended`).
   - `actions/checkout@v7.0.1`.
   - `peaceiris/actions-hugo@v3.3.0`.
   - `cloudflare/wrangler-action@v4.1.3` with pinned `wranglerVersion: "4.173.1"`.
2. **Fix confirmed defects**
   - `content/photography/_index.md`: `type: "photograpy"` → `"photography"`, so the
     custom gallery layout is actually used.
   - `layouts/partials/head/head-tags.html`: `/static/css/small-alerts.css` →
     `/css/small-alerts.css`.
   - `config.toml`: `languageCode` → `locale` (Hugo 0.158 deprecation).
   - `layouts/_default/single.html`: `.Params.title` → `.Title` (Hugo 0.169 deprecation).
3. **Deployment hardening**
   - Add `personal-website/static/robots.txt` pointing at the sitemap.
   - Add `personal-website/static/_headers` with conservative security headers.
   - Add `personal-website/static/.assetsignore` so `_headers`/`_redirects` are not served.
   - Add a PR/manual **build-only** workflow.
   - Add `permissions: contents: read`, deploy concurrency, and a job timeout.
   - Bump `compatibility_date` to `2026-12-11`.
4. **Documentation**
   - Rewrite `README.md` for the current architecture, versions, local dev, and deploy.
   - Add `.wrangler/` to `.gitignore`.
5. **Verify and publish**
   - `hugo --minify` completes with no deprecation warnings.
   - Both workflow files parse as valid YAML.
   - `wrangler deploy --dry-run` validates the Worker config (best effort; it may need
     Cloudflare auth).
   - Commit and push `HEAD:main`, so `origin/main` includes the two local commits plus Path 1.

## Non-goals

- No Tabler upgrade, CSS/JS self-hosting, or jQuery removal.
- No Hugo image pipeline, built-in search, OpenGraph/JSON-LD, analytics, or contact-form work.
- No Workers Builds migration, `wrangler.jsonc` migration, or visual redesign.
- No changes to the primary worktree WIP.
- No CSP (inline scripts and third-party services would need a much larger policy).

## Approaches considered

- **Path 1 on committed baseline (chosen).** Lowest risk, isolated in this worktree, no
  collision with the uncommitted rewrite. Leaves the WIP free to merge later.
- **Path 1 on top of the primary-worktree WIP.** Would combine the rewrite with the
  toolchain fix, but requires committing and validating an in-progress rewrite first.
- **Pause until the WIP is committed.** Safe but blocks the requested upgrade.

## Constraints

- Hugo 0.170+ has no `extended` archive; `extended: true` must be removed in the same
  change as the version bump or CI will fail to download Hugo.
- The project has no Sass, so the standard Hugo binary is sufficient.
- `_headers` applies to static-asset responses only; Worker-generated responses would need
  headers in code (there is no Worker script here).
- The `CF_API_TOKEN` secret must have Account → Workers Scripts:Edit, Zone → Zone:Read
  (Wrangler resolves the `zone_name` route), and Zone → Workers Routes:Edit; the
  **Edit Cloudflare Workers** token template covers these. This cannot be verified from
  the repository.
- Keep the `anildewani.com/*` route, `workers_dev = false`, and `404-page` behavior.
- `robots.txt`, `_headers`, and `.assetsignore` placed in `static/` are emitted into
  `public/` by Hugo (verified in a temp build).

## Change list

| File | Change |
|---|---|
| `.github/workflows/deploy.yml` | Hugo 0.172.0 (no extended), checkout v7.0.1, actions-hugo v3.3.0, wrangler-action v4.1.3, pinned Wrangler, permissions, concurrency, timeout |
| `.github/workflows/build.yml` | New PR/manual build-only workflow |
| `wrangler.toml` | `compatibility_date = "2026-12-11"` |
| `personal-website/config.toml` | `languageCode` → `locale = "en-US"` |
| `personal-website/layouts/_default/single.html` | `.Params.title` → `.Title` (heading + Disqus identifier) |
| `personal-website/content/photography/_index.md` | `type` typo fix |
| `personal-website/layouts/partials/head/head-tags.html` | stylesheet path fix |
| `personal-website/static/robots.txt` | New |
| `personal-website/static/_headers` | New: nosniff, frame, referrer, permissions, HSTS |
| `personal-website/static/.assetsignore` | New: ignore `_headers`, `_redirects` |
| `README.md` | Rewrite for Hugo 0.172 + Workers static assets + Actions |
| `.gitignore` | Add `.wrangler/` |
| `docs/superpowers/specs/2026-12-11-path1-upgrade-design.md` | This document |

## Risks and rollback

- A bad deploy is visible immediately after push. Roll back with `git revert` of the Path 1
  commit and push again; Cloudflare keeps the previous deployment until the new upload
  completes.
- The primary worktree remains at `22a5881` with its WIP. After this push, `origin/main`
  will be ahead; the WIP will need to be rebased or merged later. It will not be modified.
- If `wrangler deploy --dry-run` requires authentication, rely on the CI run as the
  authoritative config check and report that clearly.

## Verification

1. `cd personal-website && hugo --minify` → exit 0, no deprecation warnings.
2. Parse `.github/workflows/*.yml` with PyYAML.
3. `npx wrangler@4.173.1 deploy --dry-run` (best effort).
4. Confirm `public/robots.txt`, `public/_headers`, `public/.assetsignore` exist.
5. Confirm the built `/photography/` page contains the custom gallery markup and the
   `/css/small-alerts.css` link resolves.
6. Commit and push; watch the GitHub Actions deploy (cannot watch from here, but report the
   push result).
