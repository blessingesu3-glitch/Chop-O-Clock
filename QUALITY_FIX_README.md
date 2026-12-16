# Chop O'Clock — October 30, 2026 quality-check fix

This is a **targeted patch**, not a replacement project. It is designed to be applied to the **After Hours dark-theme** Chop O'Clock project, including the earlier settings-contrast and pantry-accuracy updates.

## What changed

- Escaped JSX text apostrophes that triggered `react/no-unescaped-entities`.
- Deferred client-only local preference hydration until after mount. Guest localStorage continues to work.
- Moved the online/offline indicator to `useSyncExternalStore` (correct for external browser state).
- Scheduled account reconciliation after the effect callback rather than synchronously triggering state updates in it.
- Removed an unused icon import; named the PostCSS configuration export.
- Kept CommonJS imports permissible **only** in the Node-only `scripts/**/*.cjs` files, not in application code.
- Moved browser-loaded Google Fonts to the stylesheet to remove Next's custom-font warning without requiring build-time Google network access.
- Set the Turbopack project root to the current project directory (rather than the home-directory lockfile Next was detecting).
- Aligned the Playwright journey selectors with the current three-step dark-theme UI.
- Updated a stale smoke-test assertion that expected 30+ meals for a limited pantry; this now tests realistic matches and the garri/egusi regression.

## Apply on your Mac

1. Stop `npm run dev` if it is running (`Control+C`).
2. Make a copy of your `chop-oclock-mvp` folder for backup.
3. In Terminal:

```bash
cd ~/Downloads/chop-oclock-mvp
unzip -o ~/Downloads/Chop_OClock_Quality_Check_Fix.zip -d .
rm -rf .next
npm run check
npx playwright install chromium
npm run test:e2e
```

You should already have `node_modules` installed. You do not need to delete your local guest data, `.env.local`, or Supabase settings. If npm reports a missing dependency, run `npm install` in the project folder first.

## Verification caveat

The dependency-free TypeScript syntax and recommendation smoke tests pass in the packaging environment. The full ESLint, Next.js build and live browser tests have **not** run there because npm registry DNS resolution failed. The tests above need to complete on your Mac before calling this a fully verified release.
