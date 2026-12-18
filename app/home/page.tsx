'use client';
import {useEffect} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowRight, CheckCircle2, Clock3, ChefHat, ShoppingBag, Sparkles, RefreshCw} from 'lucide-react';
import {AppFrame, Button, Loading, MealArt} from '@/components/ui';
import {useApp} from '@/components/app-provider';
import {mealById} from '@/lib/meals/catalogue';
export default function Home(){
 const router=useRouter();const {ready,data,today}=useApp();
 useEffect(()=>{if(ready&&!data.onboarded)router.replace('/onboarding')},[ready,data.onboarded,router]);
 if(!ready||!data.onboarded)return <Loading/>;
 const meal=today?mealById(today.mealId):undefined;
 const previous=data.decisions.filter(d=>d.id!==today?.id).slice(0,3);
 return <AppFrame><div className="night-home">
  <section className="night-hero" aria-labelledby="home-heading">
   <div className="night-hero-photo"><Image src="/food/after-work-table.webp" alt="Warm Nigerian dinner with rice, stew, egg and plantain on the table" fill priority sizes="(max-width:760px) 100vw, 65vw" className="night-cover"/></div>
   <div className="night-hero-content"><span className="night-kicker"><Clock3 size={12}/> IT&apos;S CLOSING TIME{data.preferences.name?`, ${data.preferences.name.toUpperCase()}`:''}.</span><h1 id="home-heading">Omo, you<br/>don close?</h1><p>You&apos;ve done enough thinking for today.<br className="night-desktop-break"/> Let&apos;s figure out what you&apos;re eating tonight.</p><Button href={meal?'/sorted':'/check-in'}>{meal?'See tonight’s dinner':'Sort my dinner'}</Button></div>
   <div className="night-hero-bottom"><span><Clock3 size={16}/> Quick ideas</span><span><Sparkles size={16}/> Nigerian meals</span><span><ShoppingBag size={16}/> Cook or buy</span><span><ChefHat size={16}/> Fits your day</span></div>
  </section>
  <div className="night-home-after">
   {meal?<section className="night-tonight"><div className="night-tonight-heading"><span><CheckCircle2 size={18}/> TONIGHT&apos;S DECISION</span><Link href="/sorted">View steps <ArrowRight size={16}/></Link></div><div className="night-tonight-row"><div className="night-tonight-thumb"><MealArt meal={meal}/></div><div><h2>{meal.name}</h2><p>One less thing to think about.</p><span>{meal.category==='buy'?'Confirm with your vendor':`${meal.minutes} min · ${meal.category==='quick'?'Quick fix':'Cook at home'}`}</span></div><Link href="/check-in" className="night-link-muted"><RefreshCw size={15}/> Change</Link></div></section>:<section className="night-help-line"><div><span>YOUR EVENING, SIMPLIFIED</span><h2>One good idea. Then you&apos;re done.</h2></div><p>Tell us how you feel, confirm what&apos;s available, and get a dinner recommendation that actually makes sense.</p><Link href="/check-in" aria-label="Start dinner check-in"><ArrowRight size={22}/></Link></section>}
   {previous.length>0&&<section className="night-recent"><div className="night-recent-header"><h2>Previously on your plate</h2><Link href="/history">View history <ArrowRight size={15}/></Link></div><div className="night-recent-list">{previous.map(d=>{const m=mealById(d.mealId);return <article key={d.id}><div className="night-recent-thumb">{m&&<MealArt meal={m}/>}</div><div><strong>{m?.name??'Dinner'}</strong><small>{new Date(d.createdAt).toLocaleDateString('en-NG',{day:'numeric',month:'short'})}</small></div></article>})}</div></section>}
  </div>
 </div></AppFrame>;
}
