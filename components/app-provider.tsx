'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { getSupabase } from '@/lib/supabase/client';
import { mergeDecisions, readLocal, writeLocal } from '@/lib/storage/local';
import { initialData, localDay, newId } from '@/lib/types';
import type { AppData, CheckIn, DinnerDecision, Preferences } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

type Context = { data: AppData; ready: boolean; user: User | null; syncMessage: string; savePreferences: (prefs: Partial<Preferences>) => void; finishOnboarding: (prefs: Partial<Preferences>) => void; saveCheckIn: (check: CheckIn) => void; decide: (mealId: string, checkIn: CheckIn) => DinnerDecision; today: DinnerDecision | undefined; signIn: (email: string) => Promise<string>; signOut: () => Promise<void> };
const AppContext = createContext<Context | null>(null);
export function useApp() { const ctx = useContext(AppContext); if (!ctx) throw new Error('AppProvider missing'); return ctx; }
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(initialData);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [cloudReadyFor, setCloudReadyFor] = useState<string | null>(null);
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
    const local = readLocal();
    const [prefsResponse, historyResponse] = await Promise.all([
      supabase.from('user_preferences').select('data,updated_at').eq('user_id', id).maybeSingle(),
      supabase.from('dinner_decisions').select('payload').eq('user_id', id).order('created_at', { ascending: false }).limit(120)
    ]);
    if (prefsResponse.error || historyResponse.error) throw new Error(prefsResponse.error?.message || historyResponse.error?.message);
    const remotePrefs = prefsResponse.data?.data as Preferences | undefined;
    const remoteHistory = (historyResponse.data || []).map((r: {payload: DinnerDecision}) => r.payload);
    const preferences = remotePrefs && (remotePrefs.updatedAt || '') > local.preferences.updatedAt ? remotePrefs : local.preferences;
    const decisions = mergeDecisions(local.decisions, remoteHistory);
    const merged: AppData = { ...local, preferences, onboarded: local.onboarded || !!remotePrefs, decisions };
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
    supabase.auth.getUser().then(({data:auth}) => { if (active) setUser(auth.user); });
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
  const signIn = async (email: string) => {
    const supabase = getSupabase(); if (!supabase) throw new Error('Cloud sync is not configured yet. Guest mode works without it.');
    const {error} = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
    if (error) throw error;
    return 'Magic link sent. Open your email on this device or another device to sign in.';
  };
  const signOut = async () => { await getSupabase()?.auth.signOut(); setUser(null); setSyncMessage('Signed out. Local preferences remain on this device.'); };
  return <AppContext.Provider value={{data,ready,user,syncMessage,savePreferences,finishOnboarding,saveCheckIn,decide,today,signIn,signOut}}>{children}</AppContext.Provider>;
}
