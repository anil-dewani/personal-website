# Path 2A — Performance, Design & SEO Upgrade

Date: 2026-12-11
Status: Implemented and deployed (`9cdbc38`)
Baseline: `main` at `ed1add4`

## Intent

Take the reconciled Hugo site to the current UI kit and finish the performance, SEO, and
accessibility work that does not require new Cloudflare infrastructure. Keep 2B/2C
(Hugo search, Cloudflare previews/analytics, optional contact form) for the next stage.

## Decisions

- **Tabler 1.8.2**, vendored into `assets/vendor/tabler/` and served with Hugo Pipes
  (`fingerprint` + SRI). Drop the jsDelivr and Google Fonts third-party requests.
- **Inter variable font**, self-hosted at `static/fonts/inter-latin-wght-normal-v1.woff2`
  (47 KB) with `font-display: swap` and a preload. Replace the old Google Fonts links.
- Move custom styles from an inline `<style>` block into `assets/css/site.css`, then
  minify and fingerprint it.
- Remove the unused `static/css/small-alerts.css`.
- Move the nine blog PNGs from `static/blog-images/` to `assets/blog-images/`; the image
  render hook resizes them to 800 px WebP (and 1600 px when the source is wider), emits
  `srcset`, explicit dimensions, `decoding="async"`, lazy loading, and an eager
  `fetchpriority="high"` first image.
- Create a 1200×630 `static/og.jpg` from the “Cloudy Reflections” photograph; use it as
  the page and post OpenGraph/Twitter image.
- Add canonical URLs and JSON-LD: `Person` on non-post pages, `BlogPosting` on posts.
- Accessibility: the navbar brand becomes a `div` (not a second `h1`), a visually hidden
  `h1` is added to non-post pages, the logo describes the site, gallery dead links are
  removed, icon links get labels, and external new-tab links get `rel="noopener"`.
- Performance: first three gallery images and the first blog image are eager/high
  priority; the rest stay lazy. Hashed CSS/JS, font, gallery, and blog assets get
  immutable cache headers.
- Disable unused taxonomy/term pages; add `lastmod` to the home/about/photography
  sections; remove unused static assets and placeholder params; add a build-time guard
  for missing gallery images.

## Non-goals

- Hugo built-in search, Cloudflare previews, Workers Builds, the `cf` CLI, Cloudflare Web
  Analytics, and the optional contact-form Worker. These are 2B/2C.
- Removing the two unused gallery source photos (`014.jpg`, `029.jpg`).

## Verification

- Clean Hugo build with `--printPathWarnings`; 11 pages, 97 processed images, no warnings.
- Output 8 MB total; blog images 532 KB of WebP (down from 4.8 MB of PNGs).
- Visual QA at 1280 px: home, blog list, photography gallery, and the blog post with
  rendered WebP images; no console errors.
- Automated checks pass for local fingerprinted assets, font preload, blog `srcset`,
  OG/Twitter images, canonical links, valid JSON-LD, one `h1` per page, gallery eager/lazy
  behavior, 30-card mapping, taxonomy removal, cache headers, sitemap `lastmod`, unused
  asset/param cleanup, and the missing-image guard.
