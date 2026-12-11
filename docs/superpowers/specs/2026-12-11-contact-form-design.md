# Contact Form — Turnstile + Email Service

Date: 2026-12-11
Status: Deployed (`b0a334c`); endpoint verified; final Turnstile/email test pending a normal browser
Baseline: `main` at `b6183e4`

## Intent

Add a real contact form to the site without a third-party form service. Use Cloudflare
Turnstile for bot protection and Cloudflare Email Service for delivery to the site owner.

## Decisions

- **Existing Turnstile widget:** use the provided site key
  `0x4AAAAAAGqqvNPy4-qG4bEq`; do not create a replacement widget.
- **Frontend:** `/contact/` page with name, email, message, a hidden honeypot field, and an
  explicitly rendered Turnstile widget with `action: "contact"`. The submit handler posts
  JSON to `/api/contact`, resets the form, and resets the Turnstile widget because tokens
  are single-use.
- **Backend:** `worker/index.js` serves assets through the `ASSETS` binding and handles
  `POST /api/contact`. It validates lengths and the email format, rejects filled
  honeypots, calls Turnstile Siteverify with the secret, `remoteip`, and a 10-second
  timeout, then requires `success`, action `contact`, and an approved hostname.
- **Hostnames:** `anildewani.com` and `www.anildewani.com` from
  `TURNSTILE_HOSTNAMES`; preview hostnames matching
  `pr-<number>-personal-website.<subdomain>.workers.dev` are also accepted.
- **Email:** `[[send_email]]` binding `EMAIL` restricted to
  `destination_address = "contact@anildewani.com"`. The Worker sends from
  `MAIL_FROM` (`website@anildewani.com`) with `replyTo` set to the submitter's email.
  The sender domain must be onboarded for Email Sending; on the Workers Free plan the
  recipient must be a verified destination address.
- **Secrets:** the `TURNSTILE_SECRET_KEY` GitHub secret is passed to the deploy and preview
  actions, which bind it to the Worker. It is not committed to the repository.
- **Observability:** Workers Logs are enabled so email/siteverify error codes can be
  inspected.

## Security

- Turnstile Siteverify is server-side only.
- Tokens are limited to 2048 bytes and rejected when Siteverify fails.
- Honeypot submissions return a success-like response without sending email.
- Fields are length-limited and HTML-escaped in the email body.
- The `send_email` binding can only send to the configured destination.
- No submitter auto-reply: that would require sending to arbitrary recipients.

## Cost

- Workers Free: 100,000 requests/day; static assets are free.
- Turnstile Free: unlimited challenges, up to 20 widgets.
- Email Routing: free and unlimited inbound.
- Email Sending: free to verified destination addresses on every plan. Sending to
  arbitrary recipients requires Workers Paid ($5/month minimum, 3,000 emails/month
  included, then $0.35 per 1,000).
- This form sends only to the owner's verified address, so it fits the free plan.

## Non-goals

- Auto-replies to arbitrary submitter addresses (requires Workers Paid).
- Marketing or newsletter email (Cloudflare Email Service is transactional).
- Database storage, CRM integration, or attachments.

## Verification

- `hugo --minify --gc --printPathWarnings`: 13 pages, no warnings; contact page includes
  the site key, Turnstile script, hashed form JS, and Contact navigation link.
- `wrangler deploy --dry-run`: Worker + assets + `EMAIL`, `ASSETS`, `MAIL_FROM`, and
  `TURNSTILE_HOSTNAMES` bindings validate.
- Live production: `/contact/` returns 200; `/api/contact` returns 405 for GET, 400 for an
  empty payload, and 403 for a dummy Turnstile token. The deploy log confirms
  `TURNSTILE_SECRET_KEY` was bound to the Worker.
- Remaining human test: the in-app agent browser cannot complete the Turnstile challenge
  (`No available adapters`), so submit the form once in Chrome/Safari and confirm the
  success message and one delivered email. The Worker rejects replayed tokens by design.
