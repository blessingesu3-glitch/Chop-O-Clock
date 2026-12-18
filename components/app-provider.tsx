'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { cloudAvailable, getSupabase } from '@/lib/supabase/client';
import { clearLocal, mergeDecisions, readLocal, writeLocal } from '@/lib/storage/local';
import { initialData, localDay, newId } from '@/lib/types';
import type { AppData, CheckIn, DinnerDecision, Preferences } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

type Context = { data: AppData; ready: boolean; user: User | null; syncMessage: string; savePreferences: (prefs: Partial<Preferences>) => void; finishOnboarding: (prefs: Partial<Preferences>) => void; saveCheckIn: (check: CheckIn) => void; decide: (mealId: string, checkIn: CheckIn) => DinnerDecision; today: DinnerDecision | undefined; signIn: (email: string) => Promise<string>; signUp: (name: string, email: string) => Promise<string>; signOut: () => Promise<void>; authRequired: boolean; authReady: boolean; accountReady: boolean };
const AppContext = createContext<Context | null>(null);
export function useApp() { const ctx = useContext(AppContext); if (!ctx) throw new Error('AppProvider missing'); return ctx; }
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(initialData);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [cloudReadyFor, setCloudReadyFor] = useState<string | null>(null);
  const [syncFailedFor, setSyncFailedFor] = useState<string | null>(null);
  // Accounts are required whenever Supabase is configured; without it (local dev/tests) the app runs in guest mode.
  const authRequired = cloudAvailable();
  const [authReady, setAuthReady] = useState(!authRequired);
  // Read device preferences only after mounting; avoid SSR hydration mismatches.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setData(readLocal());
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { if (ready) writeLocal(data); }, [ready, data]);

  const reconcile = useCallback(async (id: string) => {
    const supabase = getSupabase(); if (!supabase) return;
    const stored = readLocal();
    // Never merge another account's device data into this one (shared phones).
    const local = stored.ownerId && stored.ownerId !== id ? initialData : stored;
    const [prefsResponse, historyResponse] = await Promise.all([
      supabase.from('user_preferences').select('data,updated_at').eq('user_id', id).maybeSingle(),
      supabase.from('dinner_decisions').select('payload').eq('user_id', id).order('created_at', { ascending: false }).limit(120)
    ]);
    if (prefsResponse.error || historyResponse.error) throw new Error(prefsResponse.error?.message || historyResponse.error?.message);
    const remotePrefs = prefsResponse.data?.data as Preferences | undefined;
    const remoteHistory = (historyResponse.data || []).map((r: {payload: DinnerDecision}) => r.payload);
    const chosen = remotePrefs && (remotePrefs.updatedAt || '') > local.preferences.updatedAt ? remotePrefs : local.preferences;
    const {data:who} = await supabase.auth.getUser();
    const signupName = typeof who.user?.user_metadata?.name === 'string' ? who.user.user_metadata.name.slice(0, 50) : '';
    const preferences = chosen.name || !signupName ? chosen : { ...chosen, name: signupName };
    const decisions = mergeDecisions(local.decisions, remoteHistory);
    const merged: AppData = { ...local, preferences, onboarded: local.onboarded || !!remotePrefs, decisions, ownerId: id };
    // Upload only after successful reads; preserve local data on sync failures.
    const updates = await Promise.all([
      supabase.from('user_profiles').upsert({ id, display_name: preferences.name }),
      supabase.from('user_preferences').upsert({ user_id: id, data: preferences, updated_at: preferences.updatedAt || new Date().toISOString() }),
      ...decisions.map((d) => supabase.from('dinner_decisions').upsert({ user_id: id, local_date: d.localDate, meal_id: d.mealId, payload: d, created_at: d.createdAt }, { onConflict: 'user_id,local_date' }))
    ]);
    if (updates.some((r) => r.error)) throw new Error('Could not finish cloud sync');
    writeLocal(merged);
    setData(merged);
    setCloudReadyFor(id);
    setSyncMessage('Synced across devices');
  }, []);
  useEffect(() => {
    const supabase = getSupabase(); if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({data:auth}) => { if (active) { setUser(auth.session?.user || null); setAuthReady(true); } });
    const {data:listener} = supabase.auth.onAuthStateChange((_event,session) => { if (active) { setUser(session?.user || null); if (!session?.user) setCloudReadyFor(null); } });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  const userId = user?.id;
  useEffect(() => {
    if (!ready || !userId) return;
    // Schedule reconciliation outside the effect's synchronous render phase.
    const timer = window.setTimeout(() => {
      void reconcile(userId).catch((error: unknown) => {
        setSyncMessage(`Offline/local only: ${(error as Error).message}`);
        setSyncFailedFor(userId);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [ready, userId, reconcile]);
  useEffect(() => {
    if (!ready || !user || cloudReadyFor !== user.id) return;
    const sync = setTimeout(async () => {
      const supabase = getSupabase(); if (!supabase) return;
      const {error} = await supabase.from('user_preferences').upsert({ user_id: user.id, data: data.preferences, updated_at: data.preferences.updatedAt });
      if (error) setSyncMessage('Saved here; cloud sync unavailable');
    }, 900);
    return () => clearTimeout(sync);
  }, [data.preferences, ready, user, cloudReadyFor]);
  const savePreferences = useCallback((prefs: Partial<Preferences>) => setData((current) => ({ ...current, preferences: { ...current.preferences, ...prefs, updatedAt: new Date().toISOString() } })), []);
  const finishOnboarding = useCallback((prefs: Partial<Preferences>) => setData((current) => ({ ...current, onboarded: true, preferences: { ...current.preferences, ...prefs, updatedAt: new Date().toISOString() } })), []);
  const saveCheckIn = useCallback((check: CheckIn) => setData((current) => ({ ...current, lastCheckIn: check })), []);
  const decide = useCallback((mealId: string, checkIn: CheckIn) => {
    const chosen: DinnerDecision = { id: newId(), mealId, checkIn, localDate: localDay(data.preferences.timezone), createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, decisions: mergeDecisions([chosen], current.decisions) }));
    const supabase = getSupabase();
    if (user && supabase) {
      supabase.from('dinner_decisions').upsert({ user_id: user.id, local_date: chosen.localDate, meal_id: chosen.mealId, payload: chosen, created_at: chosen.createdAt }, { onConflict: 'user_id,local_date' }).then(({error}) => { if (error) setSyncMessage('Dinner saved here; cloud sync unavailable'); });
    }
    // Guest reminder suppression is sent independently to the server if online.
    if (typeof window !== 'undefined') {
      void import('@/lib/notifications/client').then(({ notifyDinnerDecision }) => notifyDinnerDecision(chosen.localDate, supabase));
    }
    return chosen;
  }, [data.preferences.timezone, user]);
  const today = useMemo(() => data.decisions.find((d) => d.localDate === localDay(data.preferences.timezone)), [data.decisions, data.preferences.timezone]);
  useEffect(() => {
    if (!ready || !today || !data.preferences.remindersEnabled) return;
    const resend = () => { if (navigator.onLine) void import('@/lib/notifications/client').then(({ notifyDinnerDecision }) => notifyDinnerDecision(today.localDate, getSupabase())); };
    resend();
    window.addEventListener('online', resend);
    return () => window.removeEventListener('online', resend);
  }, [ready, today?.localDate, data.preferences.remindersEnabled]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ready || !user || !data.preferences.remindersEnabled) return;
    void import('@/lib/notifications/client').then(({updatePush}) => updatePush(data.preferences,getSupabase()).catch(() => undefined));
  }, [ready,user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const friendly = (message: string) => /rate limit|too many|security purposes/i.test(message)
    ? 'Too many sign-in emails were sent recently. Please wait a few minutes and try again.'
    : /signups not allowed|user not found|not found/i.test(message)
      ? 'We couldn’t find an account for that email. Create one instead.'
      : message;
  const sendLink = async (email: string, create: boolean, name?: string) => {
    const supabase = getSupabase(); if (!supabase) throw new Error('Accounts are not set up yet.');
    const {error} = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: create, emailRedirectTo: `${window.location.origin}/auth/callback`, ...(name ? { data: { name: name.trim().slice(0, 50) } } : {}) } });
    if (error) throw new Error(friendly(error.message));
    return 'Link sent.';
  };
  const signIn = (email: string) => sendLink(email, false);
  const signUp = (name: string, email: string) => sendLink(email, true, name);
  const signOut = async () => {
    // Stop this phone's reminders for the account, then wipe the device copy so the next person starts clean.
    if (data.preferences.remindersEnabled) await import('@/lib/notifications/client').then(({ disablePush }) => disablePush(getSupabase())).catch(() => undefined);
    await getSupabase()?.auth.signOut();
    clearLocal(); setData(initialData); setUser(null); setCloudReadyFor(null); setSyncFailedFor(null); setSyncMessage('');
  };
  const accountReady = !authRequired || (!!user && (cloudReadyFor === user.id || syncFailedFor === user.id));
  return <AppContext.Provider value={{data,ready,user,syncMessage,savePreferences,finishOnboarding,saveCheckIn,decide,today,signIn,signUp,signOut,authRequired,authReady,accountReady}}>{children}</AppContext.Provider>;
}
