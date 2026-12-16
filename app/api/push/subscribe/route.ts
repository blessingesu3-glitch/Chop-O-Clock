import type { NextRequest } from 'next/server';
import { checkConfigured, deviceIdentity, isValidSubscription, jsonError, validSettings } from '@/lib/notifications/server';
import { getAdmin } from '@/lib/supabase/server';
export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  if (!checkConfigured()) return jsonError('Push server configuration is incomplete', 503);
  try {
    const payload = await req.json();
    const { subscription, preferences, guestToken } = payload;
    if (!isValidSubscription(subscription) || !validSettings(preferences) || !preferences.remindersEnabled) return jsonError('Invalid push subscription or reminder settings');
    const { userId, tokenHash } = await deviceIdentity(req, guestToken);
    const admin = getAdmin()!;
    const {data:existing,error:lookupError} = await admin.from('push_subscriptions').select('id,user_id,guest_token_hash').eq('endpoint', subscription.endpoint).maybeSingle();
    if (lookupError) return jsonError('Unable to check subscription', 500);
    if (existing && !((userId !== null && existing.user_id === userId) || existing.guest_token_hash === tokenHash)) return jsonError('This device is already registered to another account', 409);
    const entry = { endpoint: subscription.endpoint, subscription, user_id: userId, guest_token_hash: tokenHash, timezone: preferences.timezone, workdays: preferences.workdays, local_time: preferences.closingTime, enabled: true };
    const {data:oldDevice} = existing ? {data:null} : await admin.from('push_subscriptions').select('id,user_id,guest_token_hash').eq('guest_token_hash', tokenHash).maybeSingle();
    if (oldDevice && oldDevice.user_id && oldDevice.user_id !== userId) return jsonError('Device is registered to another account', 409);
    const id = existing?.id || oldDevice?.id;
    const {error} = id ? await admin.from('push_subscriptions').update(entry).eq('id', id) : await admin.from('push_subscriptions').insert(entry);
    if (error) return jsonError('Could not save push subscription', 500);
    return Response.json({ ok: true });
  } catch (e) { return jsonError((e as Error).message, 400); }
}
