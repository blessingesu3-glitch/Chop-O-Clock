'use client';
import Link from 'next/link';
import {Check, CircleAlert, RotateCcw, PartyPopper} from 'lucide-react';
import {AppFrame, Button, Loading, MealArt, MealMeta} from '@/components/ui';
import {useApp} from '@/components/app-provider';
import {mealById} from '@/lib/meals/catalogue';
import {ingredientKey} from '@/lib/recommendation/ingredients';
export default function Sorted(){
 const {ready,today}=useApp();if(!ready)return <Loading/>;
 const meal=today?mealById(today.mealId):undefined;
 if(!meal)return <AppFrame><section className="night-empty"><h1>Nothing picked yet.</h1><Button href="/check-in">Sort my dinner</Button></section></AppFrame>;
 const confirmed=today?.checkIn.ingredients??[];
 const missing=meal.ingredients.filter(i=>ingredientKey(i)!=='water'&&!confirmed.some(c=>ingredientKey(c)===ingredientKey(i)));
 return <AppFrame eyebrow="ONE LESS THING"><div className="night-sorted"><section className="night-sorted-intro"><span className="night-sorted-celebrate"><Check size={30}/></span><span className="night-kicker">ALL TAKEN CARE OF</span><h1>Dinner<br/>sorted!</h1><p>You&apos;ve done enough for today. Here&apos;s what&apos;s next.</p><span className="night-party"><PartyPopper size={26}/></span></section><div className="night-sorted-layout"><section className="night-sorted-meal"><div className="night-sorted-photo"><MealArt meal={meal} large/></div><div className="night-sorted-meal-copy"><span className="night-kicker">TONIGHT&apos;S DINNER</span><h2>{meal.name}</h2><MealMeta meal={meal}/><span className="night-saved"><Check size={15}/> Saved in your dinner history</span></div></section><section className="night-next"><span className="night-kicker">HERE&apos;S YOUR NEXT MOVE</span><h2>Easy does it.</h2><ol>{meal.steps.map((text,i)=><li key={i}><span>{i+1}</span><p>{text}</p></li>)}</ol>{meal.category!=='buy'&&<p className="night-warning"><CircleAlert size={16}/>{missing.length?`Check these ingredients first: ${missing.join(', ')}.`:'All listed ingredients were confirmed.'}</p>}{meal.category==='buy'&&<p className="night-warning"><CircleAlert size={16}/>Check current price, availability and ingredients directly with a trusted vendor.</p>}{meal.note&&<p className="night-warning"><CircleAlert size={16}/>{meal.note}</p>}<div className="night-next-actions"><Button href="/home">Back to home</Button><Link className="night-button night-button-outline" href="/check-in"><RotateCcw size={15}/> Change dinner</Link></div></section></div></div></AppFrame>;
}
