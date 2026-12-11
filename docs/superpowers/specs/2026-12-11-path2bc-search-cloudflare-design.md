# Path 2B/2C — Search, Cloudflare Previews & Analytics

Date: 2026-12-11
Status: Implemented and deployed (`33c7ff7`); search and preview URLs verified
Baseline: `main` at `9cdbc38`

## Intent

Add the remaining high-value features without changing the static-site deployment model:
Hugo's built-in search, pull-request preview deployments on Cloudflare Workers, and
Cloudflare Web Analytics alongside the existing PostHog instrumentation.

## Decisions

- **Hugo search:** enable `[search]` for regular pages, exclude `/search/**` from the
  index, and exclude the search page from the sitemap. The `/search/` page loads the
  client module on demand and renders title/snippet results with DOM text nodes. The
  search JS is fingerprinted; `/_search/*` is cached for one hour.
- **Search page:** add a Search navigation item, a visible `h1`, and `noindex`. The page
  uses the existing base layout, typography, and footer.
- **PR previews:** add `.github/workflows/preview.yml` for same-repository pull requests.
  It builds the site with Hugo 0.172.0 and runs
  `wrangler preview --name pr-<number>` through `cloudflare/wrangler-action@v4.1.3`
  (Wrangler 4.173.1), then posts/updates a sticky PR comment with `preview-url`.
  The workflow uses `CF_API_TOKEN`, `GITHUB_TOKEN`, and the existing `account_id` in
  `wrangler.toml`; no new secret is required unless the action asks for `accountId`.
- **Cloudflare Web Analytics:** add an optional `cloudflare_analytics_token` param and a
  conditional beacon. Leave it empty to use the zone's automatic Web Analytics injection.
  PostHog and Crisp stay enabled.
- **Contact form:** explicitly out of scope; the site keeps the email/LinkedIn/Telegram
  links. A Worker + Email Service form is a separate project because it changes the
  Worker from assets-only to Worker + assets.

## Verification

- Hugo build with `--printPathWarnings`: 12 pages, 97 processed images, no warnings.
- `_search/client.min.<hash>.js` and `_search/meta.json` generated; `data-search-client`
  points at the fingerprinted client; the search JS asset is fingerprinted.
- Browser test: typing `technical` on `/search/` returns
  “My Code Development Philosophy” with one result and no console errors.
- Search page has `noindex`, is excluded from `sitemap.xml`, and is absent from the
  search index.
- Cloudflare beacon is absent while the token is empty (automatic injection remains a
  dashboard action).
- Preview workflow YAML parses; end-to-end verification is performed by opening a
  same-repository pull request and checking the Preview run and sticky comment.

## Preview verification

- Verified with PR #5: `https://pr-5-personal-website.timefractal.workers.dev`. The
  `Preview` workflow created the preview and posted a sticky URL comment on the PR.
