import type { NextRequest } from 'next/server';
import { deviceIdentity, jsonError } from '@/lib/notifications/server';
import { getAdmin } from '@/lib/supabase/server';
export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  if (!getAdmin()) return jsonError('Push server configuration missing', 503);
  try {
    const {endpoint,guestToken} = await req.json();
    if (typeof endpoint !== 'string') return jsonError('Invalid endpoint');
    const {userId,tokenHash} = await deviceIdentity(req,guestToken);
    const admin = getAdmin()!;
    const {data:entry} = await admin.from('push_subscriptions').select('id,user_id,guest_token_hash').eq('endpoint',endpoint).maybeSingle();
    if (entry && ((userId !== null && entry.user_id === userId) || entry.guest_token_hash === tokenHash)) {
      const {error} = await admin.from('push_subscriptions').delete().eq('id',entry.id);
      if (error) return jsonError('Could not remove subscription', 500);
    }
    return Response.json({ok:true});
  } catch (e) { return jsonError((e as Error).message); }
}
