'use client';
import {useState} from 'react';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import {PreferenceForm} from '@/components/preference-form';
import {useApp} from '@/components/app-provider';
import {getSupabase} from '@/lib/supabase/client';
import {enablePush} from '@/lib/notifications/client';
import {AppFrame,Button,Loading} from '@/components/ui';
import type {Preferences} from '@/lib/types';
export default function Onboarding(){
 const router=useRouter();const {ready,data,finishOnboarding}=useApp();const [draft,setDraft]=useState<Preferences|null>(null);const [saving,setSaving]=useState(false);const [error,setError]=useState('');const form=draft??data.preferences;
 if(!ready)return <Loading/>;
 const complete=async(skipReminder=false)=>{setSaving(true);setError('');const remindersEnabled=form.remindersEnabled&&!skipReminder;
 if(remindersEnabled){try{await enablePush(form,getSupabase())}catch(e){setError((e as Error).message+' You can continue without reminders.');setSaving(false);return}}
 finishOnboarding({...form,remindersEnabled});router.push('/home')};
 return <AppFrame eyebrow="A FEW QUICK DETAILS"><div className="night-onboarding"><section><div className="night-intro"><span className="night-kicker">MAKE IT YOURS</span><h1>Let&apos;s set you up.</h1><p>Tell us a little about your routine. We&apos;ll remember it, so evenings get easier.</p></div><div className="night-form-card"><PreferenceForm key={form.updatedAt} value={form} onChange={setDraft}/>{error&&<p className="night-error" role="alert">{error}</p>}<Button className="night-full" disabled={saving} onClick={()=>void complete()}>{saving?'Getting ready...':'Let’s go'}</Button>{error&&<button className="night-skip" type="button" onClick={()=>void complete(true)}>Continue without reminders</button>}<button className="night-skip" type="button" onClick={()=>void complete(true)}>Skip optional preferences</button></div></section><aside className="night-onboard-art"><Image src="/food/after-work-table.webp" alt="Appetising Nigerian dinner on a warm table" fill sizes="(max-width:800px) 100vw, 45vw" className="night-cover"/><div><span>YOU HAVE ENOUGH ON YOUR PLATE</span><h2>Dinner shouldn&apos;t be another task.</h2></div></aside></div></AppFrame>
}
