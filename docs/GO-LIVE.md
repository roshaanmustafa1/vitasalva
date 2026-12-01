# VITASALVA – Go-live checklist (Phase 7)

Everything below needs **owner-confirmed data or credentials**. None of it can be invented by the developer. Tick each box before switching the domain.

## 1. Business data (blocks launch)

- [ ] Final service list, real course prices and durations → `Admin → Kurse & Preise` (default price) and per session `Admin → Termine`.
- [ ] Real locations/addresses → `Admin → Standorte` (seed locations are `DEMO Straße 1`).
- [ ] Real dates and capacities → `Admin → Termine`. Delete or deactivate the seeded demo sessions.
- [ ] Real discount codes → `Admin → Rabattcodes`. Deactivate `DEMO-FAHRSCHULE` (placeholder, −€15).
- [ ] Authorisation / accreditation number text for certificates (env `CERT_AUTHORISATION`) and the final certificate wording (`server/lib/certificate.ts`).
- [ ] Cancellation/reschedule deadline (placeholder: 24 h, `CHANGE_DEADLINE_HOURS` in `server/lib/booking.ts`).
- [ ] Reissue fee for lost certificates (currently free).
- [ ] Final BG / BGW / BGN form wording (`app/pages/bg-abrechnung.vue`, `b2b.bgForm.*`).

## 2. Demo content still in the frontend (replace before launch)

Shown with a "Demo" badge; texts in `i18n/locales/de.json` / `en.json`, structure in `app/config/courses.ts`:

- [ ] `UpcomingSection`, `CourseFinderSection` (hardcoded `DEMO_COURSES`, used by the `/termine?kurs=` deep link and `/kurse/[slug]`).
- [ ] `/kurse/[slug]` course detail pages (demo services; excluded from the sitemap until real).
- [ ] Instructors and testimonials sections (demo people).
- [ ] Stock photography (Unsplash placeholders) → real VITASALVA photos.
- [ ] Legal pages `/impressum` and `/datenschutz`: bracketed placeholders `[…]` → real company data; have the privacy policy reviewed (it must cover booking data, PayPal, SMTP provider, hosting).
- [ ] Remove or update the "Demo" notices in the locale files (21 mentions in `de.json`).

## 3. Environment variables (production)

See `.env.example`. Required: `DATABASE_URL`, `SITE_URL` (real domain, https), `SMTP_*`, `SMTP_FROM`, `OFFICE_EMAIL`, `ADMIN_SESSION_SECRET`, `USER_SESSION_SECRET` (long random, different values), `ADMIN_API_KEY` (optional), `CERT_DEMO=false`.
PayPal: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV=live` (test with `sandbox` first; a live end-to-end test payment + refund is required).

## 4. Deploy steps

1. Production PostgreSQL (backups enabled).
2. `npx prisma migrate deploy` (never `migrate dev` in production).
3. Do **not** run `npm run db:seed` in production (demo data). Create real data via the admin.
4. `npm run admin:create -- <email>` for each admin.
5. `npm run build` and run the Nitro output; set `NODE_ENV=production` (secure cookies).
6. Point the domain, check TLS, then verify `https://<domain>/robots.txt` and `/sitemap.xml`.
7. Send a real test booking (private, company+BG, PayPal) and a test enquiry; check emails arrive and links use the real domain.

## 5. Regression to run before launch (owner/QA)

All pages in DE and EN, mobile and desktop; booking end-to-end incl. sold out, double booking, invalid code, reschedule/cancel; B2B flow; certificate issue → download → verify → lost request; admin CRUD incl. capacity guard; account register/login/claim; `/admin`, `/buchung/*`, `/zertifikat/*`, `/konto` are not indexed.

## Known limitations (not built)

- Customer accounts have no email verification and no "forgot password" flow.
- In-memory rate limits reset on restart and are per server instance.
- Admin UI is German only.
- Certificates: Latin-1 characters only (others transliterated), no QR code.
- No automatic PayPal refunds.
