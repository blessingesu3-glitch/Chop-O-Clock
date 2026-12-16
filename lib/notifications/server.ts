import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import type { NextRequest } from 'next/server';
import { getAdmin, resolveIdentity } from '@/lib/supabase/server';
export function digest(token: string): string { return createHash('sha256').update(token).digest('hex'); }
export async function deviceIdentity(req: NextRequest, token: unknown) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new Error('Missing valid device credential');
  return { userId: await resolveIdentity(req.headers.get('authorization')), tokenHash: digest(token) };
}
export function checkConfigured() { return !!(getAdmin() && process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_SUBJECT); }
export function jsonError(message: string, status = 400) { return Response.json({ error: message }, { status }); }
export function isValidSubscription(x: unknown): x is { endpoint: string; keys: { auth: string; p256dh: string } } {
  if (typeof x !== 'object' || x === null) return false;
  const obj = x as Record<string, unknown>;
  if (typeof obj.endpoint !== 'string' || obj.endpoint.length > 2000) return false;
  try {
    const url = new URL(obj.endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || isIP(url.hostname.replace(/^\[|\]$/g, '')) || /(^localhost$|\.localhost$|\.local$|\.internal$)/i.test(url.hostname)) return false;
  } catch { return false; }
  const keys = obj.keys as Record<string, unknown> | null;
  return !!keys && typeof keys.auth === 'string' && typeof keys.p256dh === 'string' && keys.auth.length < 300 && keys.p256dh.length < 300;
}
export function validSettings(p: unknown): p is { closingTime: string; workdays: number[]; timezone: string; remindersEnabled: boolean } {
  if (!p || typeof p !== 'object') return false;
  const v = p as Record<string, unknown>;
  if (typeof v.closingTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.closingTime)) return false;
  if (!Array.isArray(v.workdays) || v.workdays.length > 7 || v.workdays.some((x) => !Number.isInteger(x) || x < 1 || x > 7)) return false;
  if (typeof v.remindersEnabled !== 'boolean' || typeof v.timezone !== 'string' || v.timezone.length > 100) return false;
  try { new Intl.DateTimeFormat('en-US', {timeZone: v.timezone}); return true; } catch { return false; }
}
