# Chop O'Clock — Butter & Deep Green brand update

## Approved identity
- **Butter:** `#FFEFB3` — headlines, CTAs, progress, selected states and active navigation.
- **Deep Green:** `#013E37` — app background and text on Butter buttons.
- **Warm Cream:** `#FFF9E9` — supporting text and the pale details within the existing logo.
- **Muted Green:** `#245B50` — raised surfaces and selected backgrounds.
- **Soft Green:** `#E2EBDD` — success labels and subtle emphasis.

Single source of truth: `app/brand-tokens.css`. Complementary dark-green surface and border tokens are derived for legibility.

## Scope
Updated colours in `app/globals.css`, `app/studio.css` and `app/night.css` without changing their layout selectors, breakpoints, structure or animations. Updated app `themeColor` and PWA manifest theme/background, updated service-worker cache version, and recoloured **the original clock-and-fork symbol**, keeping its shape. The original source brand assets remain in `brand-assets/` for comparison; new dark/light SVG logos are in `public/` and PWA icon PNGs are regenerated from the same vector.

**No data model, API, recommendation, auth, storage, routing, scheduling, or notification functionality was changed.** `components/ui.tsx` only updates the logo source path. `app/layout.tsx` only adds the design-token stylesheet and theme colour.

## Apply patch to existing project

Make a backup. From inside the `chop-oclock-mvp` project folder:

```sh
unzip -o ~/Downloads/Chop_OClock_Butter_Deep_Green_Brand_Patch.zip -d .
rm -rf .next
npm run dev
```

If the installed PWA still displays old colours, reload in the browser and, if necessary, close and reopen the installed app. The service-worker cache name was changed to retire older assets.

## Validation performed
- CSS syntax parsing for all four CSS stylesheets (passed).
- TypeScript source transpilation and dependency-free recommendation/reminder smoke tests: 48 meals including pantry accuracy regression (passed).
- Browser-rendered HTML/CSS composition checks using the **actual app styles and brand assets**, at 1440x900, 768x1024 and 390x844 (no horizontal overflow in checked representative home markup); supplementary mobile screen composition checks (no overflow).
- Computed background/button colours confirmed as exact `#013E37` / `#FFEFB3`.
- Contrast: Butter on Deep Green ~10.46:1; Warm Cream on Deep Green ~11.45:1, light secondary copy on raised surfaces exceeds 4.5:1.

**Not verified:** full `npm run check`, `npm run test:e2e`, production build, app runtime, browser console, or actual Next.js screenshots. The npm dependency installation timed out in this container, and the local web server was blocked. The screenshots are source-based CSS composition previews, **not live Next.js screenshots**. Run the actual application locally before approving for release. A Playwright screenshot-capture spec is included as `tests/e2e/screenshot-brand.spec.ts` for capturing real running-app screenshots on your Mac.

## Local verification

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npx playwright test tests/e2e/screenshot-brand.spec.ts --project=desktop-chrome
```

Check with your actual saved guest data at desktop, tablet and mobile sizes. Test onboarding through dinner confirmation, settings and push settings, and check the browser console. This update doesn't address pre-existing test failures.
