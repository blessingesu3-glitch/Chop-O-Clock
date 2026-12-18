# Chop O'Clock 🍲

**Clock out. Chop in.** Source implementation of a responsive desktop-and-mobile Nigerian dinner decision web app built on Next.js App Router, React, TypeScript, Tailwind CSS, optional Supabase, and Web Push. Guest mode does not require a chatbot or external credentials. Runtime verification remains pending until the dependencies can be installed.

## What is included

- Eight product screens: welcome (`/`), onboarding, home, two-step after-work check-in, ranked dinner recommendations, dinner confirmation, history, and preferences.
- **46 structured Nigerian meal options**: real ingredient requirements, preparation instructions, cooking time, active effort, dishwashing effort, leftovers and allergen data.
- Deterministic, explainable recommendations with dietary/allergen hard filters; no AI key, restaurant scraping, fake prices or fabricated delivery details.
- Guests can save choices, preferences and history on this device via `localStorage` without accounts or credentials.
- Optional Supabase email magic-link sign-in with best-effort, timestamp-aware migration of locally saved preferences and history to PostgreSQL. RLS protects signed-in users' private records.
- Installable PWA with supplied Chop O'Clock icons, service-worker push receiver and offline-cached app shells / immutable assets. Previously loaded screens may be used offline after an initial online visit; the fallback is an offline page.
- Server-side Web Push subscription, revocation, today's-dinner suppression and authenticated scheduled sender. Guests can also opt in when the push server is configured.
- Approved 2026 brand-board UI: coral-first welcome, buttercream app, playful Poppins/DM Sans styling, custom meal-family illustrations, choice chips, illustrated dinner hero and celebratory confirmation. Desktop uses responsive multi-column website layouts rather than an artificial phone frame. Mobile uses bottom navigation. Original uploaded logos and icons are preserved.
- Vitest recommendation/scheduling tests and Playwright phone/desktop happy-path tests.

## Approved UI rebuild

This package implements the cream/coral, illustrated, conversational design approved on October 30, 2026. It replaces the previous dark editorial redesign without changing the 46-meal catalogue or recommendation algorithm. The illustrations are original stylized meal-family artwork, **not photographs of an exact recipe**. They are distinguished by bread, noodles, beans, rice and general buy-food categories.

## Quick start

**Requirements:** Node.js 20.9+ (22 LTS recommended), npm and an internet connection to install dependencies.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**. No credentials are needed to onboard, save settings, choose dinner, get alternatives and revisit dinner history. You can run the app completely in guest mode. Cloud sync and push are *opt-in*, and only become functional when configured as below.

> This ZIP was built in an environment without access to the npm package registry. Source transpilation, dependency-free engine/reminder smoke checks, SVG validity, stylesheet parsing, and static Chromium layout checks passed. These do **not** verify actual React/Next.js interactions. Installing dependencies, starting Next.js, executing the Playwright browser journeys and completing a production build could **not** be verified in that environment. Run the commands under **Quality checks** on your machine or CI before launch. A live URL was not deployed.

## Environment variables

Copy `.env.example` to `.env.local`. **Do not commit `.env.local`**.

| Variable | Purpose | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Cloud sync + push |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key | Cloud sync; public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase admin key (SERVER ONLY) | Web Push backend |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Browser Push public key | Push |
| `VAPID_PRIVATE_KEY` | Web Push private key (SERVER ONLY) | Push |
| `VAPID_SUBJECT` | VAPID contact, e.g. `mailto:hello@yourdomain.com` | Push |
| `CRON_SECRET` | Long random Bearer token for cron endpoint (SERVER ONLY) | Scheduled reminders |
| `REMINDER_WINDOW_MINUTES` | Due-time tolerance, default `6` | Optional |

The only keys prefixed `NEXT_PUBLIC_` are those designed to be public. **Never** prefix admin, cron or VAPID private values with `NEXT_PUBLIC_`. VAPID keys must be an actual matched pair.

## Configure Supabase (optional)

1. Create a Supabase project. In **SQL Editor**, run [`supabase/migrations/202610300001_initial.sql`](supabase/migrations/202610300001_initial.sql), then [`supabase/migrations/202612180001_grants.sql`](supabase/migrations/202612180001_grants.sql). Newer Supabase projects don't grant table access to API roles automatically; without the second file, sign-in sync and `/api/cron/reminders` fail with `permission denied` (42501).
2. Under **Authentication → Providers → Email**, enable email sign-in / magic links. Set the project Site URL to your deployment domain, and add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback` to allowed redirect URLs.
3. Copy your Project URL, anon/publishable key and server-only service role key to `.env.local` or Vercel settings.
4. On the app's **Preferences** screen, supply an email and open the magic link. For guest-to-account migration, open the link **on the device/browser that has the guest history**; then other devices can load that account's data. A failed cloud sync leaves local data in place and is surfaced in Preferences.

### Database tables and security

`user_profiles`, `user_preferences`, `dinner_decisions`, `pantry_selections`, `saved_meals`, and `push_subscriptions`. All have RLS enabled. Authenticated users only see and write their own preference/history rows; the push subscription table is denied to public clients, with guarded server routes using a service key. Guest records are only identified on the push service by a hashed, random 256-bit secret stored locally. There are no anonymous public-read tables.

A single dinner decision is stored per account and local date; changing a decision replaces it. Guest local history is also deduplicated by local date. The app does not collect precise location or sell food.

## Configure Web Push reminders (optional)

**Web Push will not work merely because the browser supports `Notification`.** You must set up Supabase, VAPID, and an actual scheduler. Until then, reminders fail safely while dinner recommendations continue working.

1. From the project directory after `npm install`, generate your own VAPID key pair:

   ```bash
   npx web-push generate-vapid-keys
   ```

   Put the public key in `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, and private key in `VAPID_PRIVATE_KEY`. Set `VAPID_SUBJECT` to an email `mailto:` or contact URL you control.
2. Generate a high-entropy `CRON_SECRET` (e.g. `openssl rand -hex 32`). Store it only in server environment variables.
3. Deploy on HTTPS (or use `localhost` during development, where browsers allow service workers). In **Preferences**, enable Closing-time nudge and **Save my preferences**. Permission is only requested after this user action (or onboarding opt-in). The server stores the actual push subscription and workdays, local closing time and timezone.
4. **Configure an external scheduler**, such as [cron-job.org](https://cron-job.org), EasyCron or a managed cloud scheduler, to send an HTTP **GET every five minutes** to `https://YOUR-DOMAIN/api/cron/reminders` with header:

   ```text
   Authorization: Bearer YOUR_CRON_SECRET
   ```

   Cron expression: `*/5 * * * *` in UTC. Set `REMINDER_WINDOW_MINUTES=6` by default. The backend converts the current timestamp to each subscription's IANA timezone, only sends on selected workdays at the user's closing time, and skips already decided dinners. Multiple cron attempts are guarded by a conditional database claim. Invalid/stale subscriptions (HTTP 404/410) are removed. Network errors can retry within the send window.
5. Test manually from a terminal, after configuring secrets and an actual permitted browser subscription:

   ```bash
   curl -i -H "Authorization: Bearer YOUR_CRON_SECRET" \
     https://YOUR-DOMAIN/api/cron/reminders
   ```

   The JSON response shows `sent`, `skipped`, `failed` and `checked`. For an immediate end-to-end test, temporarily set your reminder to the next local minute and trigger the endpoint then; verify the notification opens `/check-in`. Return the time to your usual close time afterwards.

**Important limitations and costs:**

- **Vercel Hobby** cron is limited to once daily, with hourly timing precision; it cannot deliver minute-accurate custom per-user reminders. Use an external five-minute scheduler on Hobby, or a plan/provider with at-least-every-five-minute schedules. Vercel cron uses billable function resources subject to plan limits. Always check current scheduler pricing before relying on it.
- **Vercel Pro** supports per-minute cron; if using built-in cron, configure `vercel.json` with `{"crons":[{"path":"/api/cron/reminders","schedule":"*/5 * * * *"}]}`, and set `CRON_SECRET`. **Do not** commit that configuration on Hobby; it fails plan validation.
- iOS/iPadOS **16.4+ Web Push requires an installed Home Screen PWA**, then an explicit user permission gesture. Ordinary Safari tabs on iPhone do not provide the same support. Android Chrome and compatible desktop browsers require HTTPS, browser permission and functioning push services. Operating-system Focus, battery and browser settings can delay/suppress delivery; no guarantee of exact-minute arrival.
- A dinner chosen **offline** is saved locally; the push service will only learn about it when the app regains connectivity. The online-sync retry prevents suppression errors in typical conditions, but if offline for the entire reminder interval a reminder may still go out.
- The backend currently pages the first **1,000** enabled subscriptions per invocation (suitable for the early test, not large-scale use). Add cursor pagination, observability, retry queue and delivery metrics before significant growth. Reminders also depend on scheduler reliability and push provider availability.
- A user can disable reminders in Preferences; if currently offline, disabling the remote subscription fails visibly rather than falsely claiming remote delivery has stopped.

## Install as a PWA

- Android Chrome: open the HTTPS app, then **Install app** from browser menu when available.
- iPhone: open in Safari, tap **Share → Add to Home Screen**, then launch it from the Home Screen. Enable notifications inside the app.
- The manifest uses the original uploaded icons, `display: standalone`, coral theme and buttercream background. No fake or replacement brand art is used.
- An installed app can access previously cached app shells and core JS offline after first loading online. `localStorage` holds unsynced decisions; Supabase sync and push subscriptions require a connection.

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The tests cover allergy and diet exclusions, 46 entries and metadata, absence of invented cooked rice, low-energy/buy fallback, diversification, recent-meal downranking, timing/timezone duplicate suppression, two-step check-in, dinner alternatives, persistence after reload, history and changing preferences. The Playwright journeys need to be executed on a machine with dependencies installed.

You can also run the lightweight offline syntax/core-logic smoke script if a global `typescript` module is available:

```bash
node scripts/smoke.cjs
```

**Test status at handoff:** the above smoke script passed. Full `lint`, `typecheck`, `vitest`, `build`, and `Playwright` remain unverified because `npm install` timed out accessing the registry in the build environment. An actual push event was not tested because no Supabase/VAPID/scheduler credentials were supplied.

## Deploy to Vercel

1. Unzip, create a Git repository (`git init`), and push the project to GitHub. Keep `.env.local` out of version control.
2. Import the repository into Vercel (framework: Next.js). Build command: `npm run build` (automatic), output: Next.js default. Use Node.js 22+.
3. Set your needed environment variables under Vercel **Project Settings → Environment Variables**, and redeploy. For guest-only deployments, you can leave them blank.
4. Add the production Supabase auth callback redirect URL, run SQL migrations, create a VAPID key pair, and set up an external scheduler as detailed above if you want accounts/push.
5. Open the deployed HTTPS site on a real Android and iPhone, confirm onboarding, dietary filters, saving a dinner and reopening it, then install as a PWA and run an actual push test. Check both HTTP response and received notification; they are separate assertions.

## Architecture

```text
app/                  Next.js App Router pages and API routes
components/           Reusable interface, onboarding preference fields, app state provider
lib/meals/            Curated Nigerian meal catalogue
lib/recommendation/   Deterministic scoring, safe filtering and alternatives
lib/storage/          Local guest storage, history merge
lib/supabase/         Optional browser client and guarded server admin
lib/notifications/    Service-worker integration, push subscription and due-time rules
public/               PWA service worker, offline fallback, original logo/icons
supabase/migrations/  PostgreSQL schema and owner-only RLS policies
tests/                Unit and mobile/desktop Playwright journeys
brand-assets/         Original user-supplied image/vector reference assets
```

The scoring logic is deliberately independent of UI and cloud storage; an optional AI explanation layer can be added later without replacing dietary filtering, ranking or safeguards. **No AI API or restaurant integration is required.** This code is a first-launch MVP and not a third-party security audit, independent food allergen certification or trademark clearance.

## Responsive desktop and mobile layouts

The experience is **mobile-first, not mobile-only**. The welcome page uses an expansive split-screen desktop hero. All authenticated pages use a wide (up to 1,440px) fluid content area rather than a 620px phone column. At desktop widths, navigation appears horizontally in the header. The home, onboarding, check-in, dinner recommendations, confirmation and preferences screens use multi-column compositions where appropriate. Below desktop breakpoints, the layout stacks naturally and the navigation becomes a thumb-friendly fixed bottom bar.

To verify after `npm run dev`, open `http://localhost:3000` and resize your browser. At **1440px**, the homepage should show the dinner feature and history/decision panels side by side, with Home / Dinner / You in the header. At phone width, content should stack into a single column with Home / Dinner / You at the bottom. Automated viewport assertions are included in `tests/e2e/journey.spec.ts` (require Playwright and browser dependencies).


## Premium editorial visual refresh (October 30, 2026)

The user-facing styles were rebuilt in `app/globals.css`. The update keeps the existing
seven-screen guest flow and recommendation/data modules, while using the provided
Chop O'Clock logo and brand palette. Desktop pages use full-width editorial grids;
mobile pages retain touch-friendly controls and bottom navigation. The welcome,
home and matching meal screens use authentic food photography where available, with
an original SVG illustration as a network/offline fallback. This is **not** a change
to the meal catalogue, scoring or notification logic.

### Food photography credits and licence

The following remotely loaded images are used only in illustrative contexts where
the depicted food matches the labelled meal type. They are not presented as photos of
user-prepared food or as images for unrelated Nigerian meals.

- **Keesha's Kitchen** — Nigerian jollof rice with chicken (welcome/home and jollof recommendations): https://unsplash.com/photos/a-plate-of-food-b4Ht8TQ1JGo
- **Leti Kugler** — egg on toast (bread-and-egg recommendations): https://unsplash.com/photos/sunny-side-up-egg-on-toasted-breads-I-ykyShydj0
- **Jason Leung** — noodles with egg (noodle-and-egg recommendations): https://unsplash.com/photos/noodles-with-egg-on-blue-ceramic-bowl-arFb72Zid48

Unsplash's free licence allows commercial use and appreciates attribution:
https://unsplash.com/license . The photos are loaded directly from Unsplash's CDN;
if that CDN cannot be reached, a bundled SVG illustration displays instead. The
bundled original vector is at `public/illustrations/dinner-plate.svg`.

### Quality verification for the refresh

`node scripts/smoke.cjs` passes the dependency-free source and recommendation tests,
and the updated stylesheet parses successfully with PostCSS. Static layout
smoke renders at widths of 390, 820 and 1440px showed no horizontal overflow;
these are markup previews, not live Next.js screenshots. **A full Next.js build,
actual browser rendering and automated end-to-end tests remain unverified in the
artifact environment because registry access is unavailable**. Run `npm run check`
and `npm run test:e2e` on a computer with dependencies installed before production.
