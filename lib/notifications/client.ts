import type { SupabaseClient } from '@supabase/supabase-js';
import type { Preferences } from '@/lib/types';
const DEVICE_KEY = 'chop-oclock:device-secret';
const keyBytes = (base64: string) => Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
function deviceSecret() {
  let secret = localStorage.getItem(DEVICE_KEY);
  if (!secret) { const bytes = new Uint8Array(32); crypto.getRandomValues(bytes); secret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(DEVICE_KEY, secret); }
  return secret;
}
export function pushSupported() { return typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
async function sessionHeader(client: SupabaseClient | null): Promise<Record<string, string>> {
  const token = (await client?.auth.getSession())?.data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
async function send(path: string, data: object, client: SupabaseClient | null) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...await sessionHeader(client) }, body: JSON.stringify({ ...data, guestToken: deviceSecret() }) });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || 'Could not update reminders');
  return json;
}
export async function enablePush(prefs: Preferences, client: SupabaseClient | null) {
  if (!pushSupported()) throw new Error('Push is not supported here. On iPhone, add the app to your Home Screen first.');
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publicKey) throw new Error('Push has not been configured on the server yet.');
  // Called only on an explicit user click.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notifications were not allowed in your browser settings.');
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) as BufferSource });
  try {
    await send('/api/push/subscribe', { subscription: subscription.toJSON(), preferences: prefs }, client);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
}
export async function updatePush(prefs: Preferences, client: SupabaseClient | null) {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.ready;
  const subscription = await reg.pushManager.getSubscription();
  if (!subscription) return;
  if (!prefs.remindersEnabled) {
    await disablePush(client);
  } else {
    await send('/api/push/subscribe', { subscription: subscription.toJSON(), preferences: prefs }, client);
  }
}
export async function disablePush(client: SupabaseClient | null) {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    // Do not erase the browser subscription until server removal succeeds.
    await send('/api/push/unsubscribe', { endpoint: subscription.endpoint }, client);
    await subscription.unsubscribe();
  }
}
export async function notifyDinnerDecision(localDate: string, client: SupabaseClient | null) {
  try { if (localStorage.getItem(DEVICE_KEY)) await send('/api/push/decision', { localDate }, client); }
  catch { /* guest decision remains saved offline; retry on next network opportunity */ }
}
