'use client';
import {useEffect} from 'react';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import {ArrowRight,Clock3} from 'lucide-react';
import {Logo,Loading} from '@/components/ui';
import {useApp} from '@/components/app-provider';
export default function Welcome(){const router=useRouter();const {ready,data}=useApp();useEffect(()=>{if(ready&&data.onboarded)router.replace('/home')},[ready,data.onboarded,router]);if(!ready)return <Loading/>;return <main className="night-welcome"><div className="night-welcome-photo"><Image src="/food/after-work-table.webp" alt="A warm Nigerian meal of rice, plantain and stew" fill priority sizes="100vw" className="night-cover"/></div><div className="night-welcome-inner"><header><Logo big/><span>FOR YOUR AFTER-WORK SELF</span></header><div className="night-welcome-content"><span className="night-kicker"><Clock3 size={13}/> CLOCK OUT. CHOP IN.</span><h1>Work don<br/>finish.<br/><em>Dinner nko?</em></h1><p>You survived the day. Let&apos;s make figuring out dinner the easy part.</p><button type="button" className="night-button night-button-primary" onClick={()=>router.push(data.onboarded?'/home':'/onboarding')}>Oya, let&apos;s start <ArrowRight size={18}/></button><button type="button" className="night-welcome-link" onClick={()=>router.push(data.onboarded?'/home':'/onboarding')}>Explore the dinner flow</button></div><footer><span>ONE LESS DECISION AFTER WORK</span><span>MADE FOR THE 9–5 PEOPLE</span></footer></div></main>}
