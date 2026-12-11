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
- Blog images are served locally from `personal-website/static/blog-images/`.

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
