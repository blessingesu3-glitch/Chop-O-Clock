'use client';
import {useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {RefreshCw,ShoppingBag,SlidersHorizontal,AlertCircle,Check,ArrowRight} from 'lucide-react';
import {AppFrame,Button,Loading,MealArt,MealMeta} from '@/components/ui';
import {useApp} from '@/components/app-provider';
import {MEALS} from '@/lib/meals/catalogue';
import {buyAlternative,nearMisses,pickRecommendations,scoreMeals} from '@/lib/recommendation/engine';
import type {ScoredMeal} from '@/lib/types';
import { localDay } from '@/lib/types';
const categories:Record<string,string>={quick:'QUICK & EASY',cook:'COOK AT HOME',buy:'BUY FOOD'};
export default function Recommendations(){
 const router=useRouter();const {ready,data,decide}=useApp();const [round,setRound]=useState(0);const [notice,setNotice]=useState('');const check=data.lastCheckIn?.localDate === localDay(data.preferences.timezone) ? data.lastCheckIn : null;
 const ranked=useMemo(()=>check?scoreMeals(check,data.preferences,data.decisions,MEALS):[],[check,data.preferences,data.decisions]);
 const suggestions=useMemo(()=>pickRecommendations(ranked,round*3),[ranked,round]);
 const almost=useMemo(()=>check?nearMisses(check,data.preferences):[],[check,data.preferences]);
 if(!ready)return <Loading/>;
 if(!check)return <AppFrame><section className="night-empty"><h1>Let&apos;s check in first.</h1><p>A few quick taps, then dinner.</p><Button href="/check-in">Start check-in</Button></section></AppFrame>;
 const choose=(pick:ScoredMeal)=>{decide(pick.meal.id,check);router.push('/sorted')};
 const buy=()=>{const pick=buyAlternative(ranked);if(pick)choose(pick);else setNotice('No safe buy-food option matches your dietary rules. Please confirm ingredients with a trusted vendor.')};
 const primary=suggestions[0];
 return <AppFrame back="/check-in" eyebrow="TONIGHT'S RECOMMENDATION"><div className="night-rec">
 {primary?<>{!check.ingredients.length && <div className="pantry-unknown-hint" role="note">We don&apos;t know what&apos;s in your kitchen yet, so we&apos;re suggesting buying food instead of inventing ingredients. <Link href="/check-in">Confirm ingredients</Link> for a cooking option.</div>}<div className="night-rec-layout"><section className="night-rec-primary"><div className="night-rec-image"><MealArt meal={primary.meal} large/><span className="night-match-badge"><Check size={13}/> RECOMMENDED FOR YOU</span></div><div className="night-rec-content"><span className="night-kicker">{categories[primary.meal.category]}</span><h1>{primary.meal.name}</h1><MealMeta meal={primary.meal}/><p className="night-rec-reason">{primary.reason}</p>{primary.meal.category!=='buy'&&<div className="night-ingredients-summary"><div><Check size={16}/><span><strong>You have</strong><small>{primary.available.length?primary.available.join(', '):'No confirmed ingredients'}</small></span></div><div><AlertCircle size={16}/><span><strong>Check before cooking</strong><small>{primary.missing.length?primary.missing.join(', '):'No missing items flagged'}</small></span></div></div>}{primary.meal.note&&<p className="night-note"><AlertCircle size={15}/>{primary.meal.note}</p>}{almost.length>0&&<div className="night-nearmiss" role="note"><strong>One item away</strong>{almost.map(a=><p key={a.meal.id}>{check.location==='commute'?<>Pick up <b>{a.need.toLowerCase()}</b> on the way and <b>{a.meal.name}</b> works.</>:<>Got <b>{a.need.toLowerCase()}</b>? Then <b>{a.meal.name}</b> is possible.</>}</p>)}<Link href="/check-in">Update my ingredients</Link></div>}<div className="night-rec-buttons"><Button onClick={()=>choose(primary)}>Yes, that&apos;s dinner</Button><Link className="night-button night-button-outline" href="/alternatives">Give me another idea <ArrowRight size={16}/></Link></div></div></section><aside className="night-rec-aside"><span className="night-kicker">CURATED, NOT ENDLESS</span><h2>Not quite feeling it?</h2><p>Here are two other good options for your evening.</p><div className="night-alternatives-list">{suggestions.slice(1).map(p=><button type="button" key={p.meal.id} onClick={()=>choose(p)}><div className="night-alternative-thumb"><MealArt meal={p.meal}/></div><span><strong>{p.meal.name}</strong><small>{p.meal.category==='buy'?'Check a trusted vendor':`${p.meal.minutes} min · ${categories[p.meal.category].toLowerCase()}`}</small></span><ArrowRight size={17}/></button>)}</div><div className="night-rec-aside-actions"><button onClick={()=>{setRound(i=>(i+1)*3>=ranked.length?0:i+1);setNotice('')}} type="button"><RefreshCw size={17}/> More options</button><button type="button" onClick={buy}><ShoppingBag size={17}/> I&apos;ll just buy food</button><button onClick={()=>router.push('/check-in')} type="button"><SlidersHorizontal size={17}/> Change my answers</button></div>{notice&&<p role="alert" className="night-note">{notice}</p>}</aside></div></>:<section className="night-empty"><h1>No safe match just yet.</h1><p>Your dietary restrictions filtered out the available options. Try a new check-in or review your preferences.</p><Button href="/check-in">Change my answers</Button></section>}
 </div></AppFrame>;
}
