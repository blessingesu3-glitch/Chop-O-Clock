CHOP O'CLOCK — AFTER-HOURS SETTINGS CONTRAST FIX

This patch changes ONLY app/night.css and does not touch any app logic,
authentication, Supabase, preferences, notification settings or data.

Cause:
The installed code is mixing an older settings page (with classes like
.settings-sheet and .sync-panel) and the newer dark night.css. The older
light/white surfaces weren't covered by the new settings colour overrides.
The result was cream text on white backgrounds.

Installation:
1. Back up app/night.css in your local project.
2. Stop npm run dev (Control + C).
3. In Terminal, navigate to your existing chop-oclock-mvp project folder.
4. From that folder, run:
   unzip -o ~/Downloads/Chop_OClock_Settings_Contrast_Fix.zip -d .
   rm -rf .next
   npm run dev
5. Open http://localhost:3000/preferences and use Cmd+Shift+R.

Verification performed:
- CSS parsed successfully (tinycss2).
- Chromium rendered the older settings markup with the patched CSS
  at 1440x900 and 390x844, with no horizontal overflow.
- Browser-computed dark panel colours and legible text were confirmed.
- Full Next.js app runtime and backend workflows were not executed here.
