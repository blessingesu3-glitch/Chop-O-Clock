'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {BellRing,Cloud,LogOut,Mail,Smartphone,CircleCheck,ArrowUpRight,History} from 'lucide-react';
import {useApp} from '@/components/app-provider';
import {PreferenceForm} from '@/components/preference-form';
import {AppFrame,Button,Loading} from '@/components/ui';
import {getSupabase,cloudAvailable} from '@/lib/supabase/client';
import {enablePush,updatePush,pushSupported} from '@/lib/notifications/client';
import type {Preferences} from '@/lib/types';
export default function PreferencesPage(){
 const router=useRouter();const {ready,data,user,savePreferences,signIn,signOut,syncMessage}=useApp();const [draft,setDraft]=useState<Preferences|null>(null);const form=draft??data.preferences;const [error,setError]=useState('');const [saved,setSaved]=useState(false);const [busy,setBusy]=useState(false);const [email,setEmail]=useState('');const [authMessage,setAuthMessage]=useState('');
 if(!ready)return <Loading/>;
 const save=async()=>{
   setBusy(true);setError('');setSaved(false);
   try{
     if(form.remindersEnabled&&!data.preferences.remindersEnabled)await enablePush(form,getSupabase());
     else await updatePush(form,getSupabase());
     savePreferences(form);setSaved(true);
   }catch(e){
     // A push-provider outage must never block unrelated settings like budget or allergies.
     savePreferences({...form,remindersEnabled:data.preferences.remindersEnabled});
     setDraft({...form,remindersEnabled:data.preferences.remindersEnabled});
     setSaved(true);
     setError('Other preferences saved. Reminders could not be changed: '+(e as Error).message);
   }finally{setBusy(false)}
 };
 const login=async()=>{try{setAuthMessage(await signIn(email))}catch(e){setAuthMessage((e as Error).message)}};
 return <AppFrame eyebrow="MAKE IT YOURS"><div className="studio-settings"><div className="studio-inner-head"><span className="studio-small-index">YOUR SPACE</span><h1>The way <em>you like it.</em></h1><p>A few preferences. Better dinner decisions.</p></div><div className="studio-settings-layout"><section className="studio-form-sheet studio-settings-form"><div className="studio-section-title"><span>01</span><h2>Your details & dinner preferences</h2></div><PreferenceForm key={form.updatedAt} value={form} onChange={v=>{setDraft(v);setSaved(false)}} compact/>{form.remindersEnabled&&<div className="studio-info-note"><BellRing size={18}/><span>Push needs permission, HTTPS and a configured server. On iPhone, add the app to Home Screen first.</span></div>}{!pushSupported()&&<p className="hint">Notifications aren&apos;t supported in this browser. Dinner suggestions still work.</p>}{error&&<div className="studio-alert" role="alert">{error}</div>}<Button className="studio-button-wide" disabled={busy} onClick={()=>void save()}>{busy?'Saving...':'Save my preferences'}</Button>{saved&&<p className="studio-success" role="status"><CircleCheck size={17}/> All saved. You&apos;re good to go.</p>}</section><aside className="studio-settings-side"><section><span className="studio-mini-mark"><Cloud size={20}/></span><h2>Your preferences, anywhere</h2>{user?<><p>Signed in as <strong>{user.email}</strong></p><small>{syncMessage||'Your settings and history sync across your devices.'}</small><button type="button" className="studio-inline-link" onClick={()=>void signOut().then(()=>router.replace('/'))}><LogOut size={17}/> Sign out</button><small>Signing out removes your dinner data from this device. It stays safe in your account.</small></>:<><p>Using guest mode. Your choices are saved on this device.</p><label htmlFor="login-email">Sign in to sync across devices</label><div className="studio-email"><input id="login-email" className="text-input" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/><button type="button" aria-label="Send sign-in link" disabled={!email.includes('@')} onClick={()=>void login()}><Mail size={19}/></button></div>{!cloudAvailable()&&<small>Cloud sync requires Supabase configuration.</small>}{authMessage&&<p role="status">{authMessage}</p>}</>}</section><section className="studio-install"><span className="studio-mini-mark"><Smartphone size={20}/></span><h2>Keep Chop O&apos;Clock close</h2><p>On iPhone: Safari → Share → Add to Home Screen. On Android: Chrome → Install app, when offered.</p></section><Link className="studio-settings-history" href="/history"><History size={19}/><span>View past dinner decisions</span><ArrowUpRight size={18}/></Link></aside></div></div></AppFrame>;
}
