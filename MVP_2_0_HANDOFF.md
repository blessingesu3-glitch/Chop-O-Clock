# Chop O'Clock — MVP 2.0 implementation handoff

## Scope / source of truth

This archive **extends** the earlier Butter + Deep Green Next.js application. Its existing routes, clock-and-fork brand assets, hero photograph, guest localStorage key `chop-oclock:v1`, Supabase table shape, Web Push API endpoints, scheduler and PWA remain in place. It is **not** a clean-room replacement.

### Core changes

- `lib/recommendation/engine.ts`: strict pantry gating; no assumed cooked leftovers; low-energy cooking feasibility limits; location-weighted buying guidance; recent meal penalty; dietary/allergen hard filters remain. Missing *water* is explicitly flagged as a utility rather than magically marked available. With skipped/unknown pantry, offer buy actions only and invite ingredient confirmation; this is deliberate, not a broken catalogue.
- `lib/meals/catalogue.ts`: 49 curated meal/action entries (including a generic trusted-vendor option); dry beans timings adjusted; structured equipment/situation metadata; no fabricated vendor price or duration.
- `lib/types.ts`: optional pantry confirmation status and meal equipment fields; older saved objects remain structurally supported. Check-ins are stamped with the user-local date so recommendations opened on a later day ask for a fresh check-in instead of treating an old pantry as confirmed.
- `app/check-in/page.tsx`: situation → energy → optional pantry. On return, previous/saved ingredients must be explicitly confirmed. Quick “Yes / Edit / Not sure” actions. Cooking choices distinguish raw rice from cooked rice and dry beans from cooked beans. Skipping never implies availability.
- `app/recommendations/page.tsx`: actionable explanation of why pantry-unknown users are seeing buy guidance, with a link back to check-in.
- `app/alternatives/page.tsx`: two curated secondary choices, rather than a longer feed.
- `app/preferences/page.tsx`: if push registration is unavailable, other preference changes still save; earlier reminder status is retained and a clear error is displayed.
- `public/logo-*.svg`: latest spacing correction for the approved original clock-and-fork mark.
- `tests/recommendation-v2.test.ts`, `tests/e2e/journey.spec.ts`, `tests/e2e/screenshot-brand.spec.ts`: new edge-case regression tests and revised route flows.
- `public/sw.js`: updated cache revision to dislodge old cached UI after deployment.

### What remains intentionally unchanged

The approved home layout, typography and food hero, mobile navigation, routes, Supabase RLS and table layout, auth callbacks, guest storage key, PWA manifest, push API endpoints and cron scheduler contract are preserved.

## Local setup (Mac)

1. Back up your current folder and your local `.env.local` before making changes.
2. Extract the complete ZIP and `cd` into its **inner `chop-oclock-mvp` directory**. Or apply the update ZIP **inside the root** of the existing project (where `package.json` is).
3. With Node 20.9+ installed:

```bash
npm install
cp .env.example .env.local  # only for a new install; never overwrite a configured .env.local
npm run dev
```

Open the URL printed by Next.js, usually `http://localhost:3000`. Don't assume port 3000 if already occupied.

## Test commands and screenshot evidence

```bash
npm run check
npx playwright install chromium
npm run test:e2e
npx playwright test tests/e2e/screenshot-brand.spec.ts --project=desktop-chrome
```

The final command saves **actual browser screenshots** under `brand-review-screenshots/desktop-chrome` **on the machine running Next.js**. The screenshot script captures desktop home (1440×900), tablet home (768×1024), mobile home (390×844), situation, energy, ingredients, recommendation, alternatives, confirmation, history and preferences. Review those images and browser console before launch. Screenshots from other HTML previews are not evidence that these routes work.

### Explicit verification limitations of this package

The execution environment used to prepare this archive could not fetch npm dependencies (npm install timed out). Therefore **full ESLint, complete app typecheck, production build, Playwright route journey and actual Next.js screenshots were not completed here**. A strict TypeScript check of dependency-free core modules passed; TypeScript syntax parsing passed for the source; 22 assertions in an offline Vitest-compatible harness passed; all CSS files parsed without errors. These are not substitutes for the actual `npm run check` or Playwright run on your Mac.

## Server services and secrets

No secrets are included. Guest mode works without Supabase keys. Optional Supabase sync needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only) and running the pre-existing `supabase/migrations/202610300001_initial.sql` migration (don't re-run unchanged CREATE POLICY statements on an already provisioned database). Magic-link sign-in needs correct Supabase redirect URLs.

Actual Web Push needs `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, HTTPS, working service worker and a trusted external scheduler requesting `GET /api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`. Schedule every **5 minutes or faster** to match the default six-minute eligibility window; if your scheduler runs less frequently, adjust `REMINDER_WINDOW_MINUTES` and validate missed/duplicate handling. Vercel Cron plans have cadence/usage limits: check your current plan before selecting a cadence. The scheduled route currently queries at most 1,000 push subscriptions per invocation; paging is a scalability task before a large public rollout. Subscription uniqueness and `last_notified_date` claims prevent parallel duplicate sends. Signed-in confirmation is checked against today's DB decisions; guest subscriptions use a device token hash and a stored decision date. Push delivery can fail on individual devices and is not guaranteed to arrive when the browser is closed. On iPhone, use an installed supported PWA for Web Push and allow notification permission.

## UX/technical caveats before beta

- Unknown pantry is intentionally treated conservatively: buy suggestion and prompt to confirm food. If a user has a severe allergy, the app may have no safely verifiable buy option; it displays a no-safe-match state rather than declaring an unknown vendor safe.
- Cooked food must have been safely stored; meal notes/instructions mention reheating. Information here cannot verify real-world food storage.
- The existing food image is a local *representative* asset, not a photo of every exact meal. Do not present it as an exact image for mismatched meals.
- Offline is best-effort for routes/assets previously cached by a service worker; full offline installability and push depend on browser/device.
- The older Supabase schema stores `CheckIn` inside each dinner payload; adding optional `pantryStatus` does **not** require a destructive migration.
- A browser smoke test is **still required** on the user's Mac, as a previous iteration had Playwright failures; don't treat this release as production-approved until they pass.
