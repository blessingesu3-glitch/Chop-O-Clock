# Account flow tests (fake Supabase)

These check sign-up, the email link, the sign-in gate, sign-out, returning users and shared-phone safety without a real Supabase project.

```bash
node tests/e2e/auth/supabase-mock.cjs &          # fake Supabase on :54321
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test npx next build
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test npx next start -p 3001 &
node tests/e2e/auth/account-flow.cjs
# restart the mock with RETURNING=1, then:
node tests/e2e/auth/returning-and-shared-phone.cjs
```

Rebuild without those variables afterwards; the normal Playwright suite runs in guest mode.
