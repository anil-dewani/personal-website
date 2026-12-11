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

## Site notes

- The photography gallery is data-driven from `personal-website/data/photography.yaml`.
- Gallery thumbnails and full-size images are generated as WebP at build time.
- Blog images are served locally from `personal-website/assets/blog-images/` and processed to WebP.

## Search

The `/search/` page uses Hugo 0.172's built-in client-side search (experimental). The index
is generated at build time; no external search service is used.

## Pull-request previews

`.github/workflows/preview.yml` builds the site and creates a Cloudflare Workers Preview
named `pr-<number>` for same-repository pull requests, then posts the URL as a sticky PR
comment. It uses the same `CF_API_TOKEN` secret. If the action reports a missing account
ID, add a `CF_ACCOUNT_ID` repository secret and pass it as `accountId`.

## Cloudflare Web Analytics

Enable Web Analytics for the `anildewani.com` zone in the Cloudflare dashboard for
automatic injection, or set `cloudflare_analytics_token` in `personal-website/hugo.toml`
for the manual beacon. It runs alongside PostHog.

## Contact form

`/contact/` posts to `/api/contact`, a Worker route that verifies Cloudflare Turnstile and
sends the message through Cloudflare Email Service to the verified
`contact@anildewani.com` destination. The `TURNSTILE_SECRET_KEY` repository secret is
bound to the Worker on deploy. The sender is `website@anildewani.com` (change
`MAIL_FROM` in `wrangler.toml`); the domain must be onboarded for Email Sending.

The Turnstile widget must include `anildewani.com` and any preview hostname you want to
test, such as `pr-<number>-personal-website.timefractal.workers.dev`. Preview hosts that
are not registered on the widget show a verification fallback and point to the production
contact page.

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

- `CF_API_TOKEN` — Cloudflare API token with:
  - **Account → Workers Scripts:Edit**
  - **Zone → Zone:Read** (Wrangler resolves the `zone_name` route)
  - **Zone → Workers Routes:Edit**

  The **Edit Cloudflare Workers** token template covers these permissions.

## License

MIT — see `LICENSE.md`.
