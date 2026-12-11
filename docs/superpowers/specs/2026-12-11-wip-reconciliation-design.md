# WIP Reconciliation + Image Pipeline Design

Date: 2026-12-11
Status: Implemented and deployed (`e83b04a`; review fixes in the follow-up commit)
Baseline: `origin/main` at `4d042fa` plus the uncommitted Hugo rewrite in
`~/Code/hugo-projects/personal-website`

## Intent

Integrate the uncommitted Hugo rewrite in the primary worktree with the deployed Path 1
baseline, correct the gallery mapping, finish the local blog-image work, and publish only
optimized image variants. Keep the Path 1 CI and Cloudflare static-assets hardening.

## Decisions

- Preserve the WIP by committing it on `wip-hugo-reconcile`, then rebase that branch onto
  `origin/main` (`4d042fa`). Keep the original WIP commit reachable as `wip-hugo-raw`.
- Take the WIP's `hugo.toml`, `layouts/baseof.html`, `home.html`, `list.html`,
  `single.html`, `_partials/`, `_markup/`, `data/photography.yaml`,
  `content/photography/images/`, `static/blog-images/`, and the local coding-philosophy
  cover.
- Keep Path 1's `.github/workflows/deploy.yml`, `.github/workflows/build.yml`,
  `wrangler.toml`, `README.md`, `.gitignore`, `_headers`, `robots.txt`, and
  `.assetsignore`.
- Correct `data/photography.yaml` entries 20–29 to the visually verified mapping. The
  verified order is `021` Architectural Paradise, `022` Cloudy Reflections, `023`
  Countryside Bliss, `026` Orange Sunshine, `025` Witnessing the sky show, `024` Goodbye
  Dear Sun, `027` Tropical Evening, `028` Gaze into the clouds, `030` Symmetry of the
  nature, `031` Mr Ice.
- Add `build.publishResources: false` to the photography section and always generate a
  WebP full image (`Process "webp"` / `Resize "1600x webp"`). This publishes only the
  processed thumbnails/fulls instead of originals plus variants.
- Replace the nine `i.imgur.com` blog image URLs with local `/blog-images/*.png` paths.
- Add `--printPathWarnings` to both workflows.
- Add a short README "Site notes" section describing the data-driven gallery, WebP
  processing, and local blog images.

## Non-goals

- Tabler 1.8.2, self-hosted CSS/JS, built-in search, Cloudflare Web Analytics, Workers
  Builds, the `cf` CLI, and other Path 2 work.

## Verification

- `hugo --minify --gc --printPathWarnings`: 15 pages, 88 processed images, no warnings;
  95 s cold build and 0.3 s warm rebuild.
- Output size: 12 MB total, 4.9 MB of gallery images (down from 68 MB in the raw WIP).
- Zero original numbered JPGs published; all full-image links are hashed `.webp`.
- Gallery mapping asserted against the verified order; 30 cards.
- All nine blog images local; no `i.imgur.com` references remain.
- Disqus identifier unchanged (`page.identifier="my-code-development-philosophy"`).
- Path 1 assets present: `robots.txt`, `_headers`, `.assetsignore`, `/css/small-alerts.css`.
- Workflows parse; `wrangler deploy --dry-run` succeeds. The production deploy uploaded
  81 new assets (46 already present).

## Follow-up review fixes

- Exclude the `/blog/` section page from the blog list and related-post sidebar.
- Preserve thumbnail aspect ratios instead of center-cropping portraits.
- Add `og:image`/`twitter:image` from the post cover and a site-level fallback.
- Add immutable cache headers for hashed gallery images and a weekly policy for blog
  images.
- Make the 404 home link absolute and replace the expiring Kagi avatar with `/camera.jpg`.

## Risks and rollback

- The WIP commit is preserved at `wip-hugo-raw`; aborting the reconciliation is a branch
  switch away.
- If the deployed gallery mapping is wrong, revert the single reconciliation commit and
  push; the previous Path 1 deployment remains live until the new upload completes.
- First CI build processes 88 images in roughly 90 s; the 10-minute job timeout leaves
  headroom. Build caching can be added later.
