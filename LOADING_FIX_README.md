# Chop O'Clock loading fix — October 30, 2026

This is a targeted patch for the approved-design app. The patch fixes:
1. An undefined `name` variable in the home screen (a genuine React runtime error).
2. Build-time `next/font/google` fetching, which could stall when font servers are unavailable. Fonts now load via a browser stylesheet with system fallbacks.
3. Old service worker caches intercepting local development. Development now unregisters the old worker and clears old Chop O'Clock caches.

## Install on your Mac

1. Stop the dev server with Control+C.
2. In Terminal, `cd` into your existing `chop-oclock-mvp` folder (the one containing package.json).
3. Run `unzip -o ~/Downloads/Chop_OClock_Loading_Fix.zip -d .`.
4. Run `rm -rf .next` to remove only the generated Next.js build cache.
5. Run `npm run dev`.
6. In Chrome, open http://localhost:3000 and hard refresh with Cmd+Shift+R.

If the page remains stuck, check the terminal for a red error. In Chrome also use DevTools > Application > Service Workers > Unregister and Application > Storage > Clear site data (warning: clears locally saved guest preferences). Share the *first* red error in Terminal or Console if it remains stuck. Do not wipe Chrome site data unless needed.

## Verification

Dependency-free `node scripts/smoke.cjs` passed on this patch. Full Next.js `npm run build`, lint and browser journeys have not run in this sandbox because npm registry DNS is unavailable.
