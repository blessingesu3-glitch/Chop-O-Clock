# Chop O’Clock — After Hours UI handoff (30 October 2026)

The warm-dark visual direction has received an initial positive review. This handoff updates the **existing** application’s presentation layer; it does not replace the meal catalogue, recommendation logic, user preferences, Supabase database/auth, or notification routes.

## Apply to your existing project

1. Back up the existing project folder.
2. Stop `npm run dev` using Control+C.
3. Download `Chop_OClock_After_Hours_UI_Patch.zip` into Downloads.
4. From the root of your existing `chop-oclock-mvp` project, run:

```bash
unzip -o ~/Downloads/Chop_OClock_After_Hours_UI_Patch.zip -d .
rm -rf .next
npm install
npm run dev
```

Open http://localhost:3000 and walk through welcome, onboarding, home, check-in (3 steps), recommendations, alternatives, sorted, history and settings. Existing guest data should persist because local-storage logic is untouched.

## What's changed

- Dark cream-on-charcoal atmosphere, coral buttons, editorial hero with Nigerian meal photography-style artwork.
- Dark-compatible original logo and compact navigation for desktop and mobile.
- Three-step energy, location and optional ingredients check-in; meal suggestions, alternatives, confirmation and history styling.
- Existing settings form and guest + account flows preserved.

## Checks & limitations

- PASS: `node scripts/smoke.cjs` — source transpilation and 46-meal/diet/reminder logic checks.
- PASS: CSS parser checks.
- AVAILABLE: HTML/CSS composition previews at `/mnt/data/chop-night/implementation-review/` on the author's side, not real Next.js screenshots.
- NOT VERIFIED here: npm lint, type checking, production build, Playwright E2E tests and console errors in the live app. Registry DNS returns EAI_AGAIN in this environment.
- NOT VERIFIED: push notification delivery, which needs configured keys, database and a scheduler.

Before production deployment, in the app folder run:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

See README.md for environment variables, Supabase and Vercel instructions.
