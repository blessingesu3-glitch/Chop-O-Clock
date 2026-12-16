import type { NextRequest } from 'next/server';
import { deviceIdentity, jsonError } from '@/lib/notifications/server';
import { getAdmin } from '@/lib/supabase/server';
export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  if (!getAdmin()) return jsonError('Push server configuration missing',503);
  try {
    const {localDate,guestToken} = await req.json();
    if (typeof localDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) return jsonError('Invalid date');
    const {tokenHash} = await deviceIdentity(req,guestToken);
    const {error} = await getAdmin()!.from('push_subscriptions').update({last_decision_date:localDate}).eq('guest_token_hash',tokenHash);
    if (error) return jsonError('Could not update reminder status',500);
    return Response.json({ok:true});
  } catch (e) { return jsonError((e as Error).message); }
}
