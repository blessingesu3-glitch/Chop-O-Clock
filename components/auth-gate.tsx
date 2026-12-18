'use client';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/components/app-provider';
import { Loading } from '@/components/ui';

/** Pages anyone can open. Everything else needs an account when accounts are switched on. */
const PUBLIC = new Set(['/', '/signup', '/auth/callback']);

export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authRequired, authReady, user, accountReady } = useApp();
  const isPublic = PUBLIC.has(pathname);
  const blocked = authRequired && !isPublic && authReady && !user;

  useEffect(() => { if (blocked) router.replace('/'); }, [blocked, router]);

  if (!authRequired || isPublic) return <>{children}</>;
  // Wait for the session check, then for the account's data, so returning users never flash the setup screen.
  if (!authReady || blocked || !accountReady) return <Loading />;
  return <>{children}</>;
}
