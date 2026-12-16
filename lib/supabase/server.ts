import { createClient } from '@supabase/supabase-js';
export function getAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
}
export async function resolveIdentity(authorization: string | null): Promise<string | null> {
  if (!authorization?.startsWith('Bearer ')) return null;
  const admin = getAdmin();
  if (!admin) return null;
  const { data, error } = await admin.auth.getUser(authorization.slice(7));
  if (error || !data.user) throw new Error('Invalid login session');
  return data.user.id;
}
