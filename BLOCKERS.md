# Production blockers

Generated checklist for the owner-gated launch tasks. Code can prepare the
surface area; these items still require owner access, credentials, or a manual
decision.

## Completed in code (this pass)

- [x] Contact defaults set to `hello@visaexpeditor.com` / `+1 (555) 012-3456` (fallback when env unset).
- [x] Team + pricing sections shown on About (dummy content, localized EN/ES/FR) — replace with final approved details before public launch.
- [x] Removed coming-soon product surface: real pages for Passport Power, guides, processing times, insights, and all immigration detail routes.
- [x] Downloaded free Unsplash images for site slots and all 199 destination top-location images (`public/images/final/`, `public/images/final/destinations/`). License report: `reports/image-licenses.csv`, `reports/country-image-licenses.csv`.
- [x] DB migration added: `db/migrations/002_create_app_tables.sql` (applications/contact messages/user profiles/admin notes/passport extractions). Run after 001.
- [x] Admin lead management added (applications/contact messages/status+notes) and passport MRZ extractor tool (upload -> extract MRZ/POB heuristic, manual verify, save metadata).
- [x] Sentry Next.js SDK wired (env-driven DSN, tracing/logs, tunnelRoute, source-map upload config). Set SENTRY_* env vars in Vercel.

## External blockers

- [ ] Buy/connect `visaexpeditor.com` and set canonical production env (`NEXT_PUBLIC_SITE_URL`).
- [ ] Resend: verify domain/DNS for `hello@visaexpeditor.com`, set `RESEND_API_KEY` / `RESEND_FROM_EMAIL` / `RESEND_WEBHOOK_SECRET`, configure webhook.
- [ ] Turnstile + Upstash: set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- [ ] Neon: set `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `ADMIN_EMAILS`; run migrations 001 then 002; smoke-test auth + lead forms.
- [ ] Sentry: `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` in Vercel; redeploy and confirm event arrives.
- [ ] Uptime check on `/api/health`.
- [ ] Legal review: replace draft legal content and set `LEGAL_DRAFT_BANNER=false` only after approval.

## Data / content verification

- [ ] Verify 68 launch corridors against official sources (US/GB/CA/AU × 17 top destinations) and mark verified in data pipeline.
- [ ] Replace any stock/placeholder images with brand-approved licensed finals where desired; add attribution where required.
- [ ] Replace dummy team/pricing/contact-number with final approved business details before public launch.

## Domain not purchased yet (user-confirmed)

- Domain-dependent steps (Resend domain/DNS, canonical prod URL, final email-from domain) are blocked until `visaexpeditor.com` is purchased/connected.
