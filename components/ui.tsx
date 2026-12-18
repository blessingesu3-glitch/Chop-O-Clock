'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Home, Clock3, Settings2, Utensils, History, Sparkles, Heart, UserRound } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import type { Meal } from '@/lib/types';

export function Logo({big=false}:{big?:boolean}){
 return <Link href="/home" className={`night-logo ${big?'night-logo-big':''}`} aria-label="Chop O'Clock home"><Image src="/logo-butter-green.svg" alt="Chop O'Clock. Clock out. Chop in." width={big?280:208} height={big?75:57} priority/></Link>;
}
export function Button({children,href,onClick,secondary=false,disabled=false,className='',type='button'}:{children:ReactNode;href?:string;onClick?:()=>void;secondary?:boolean;disabled?:boolean;className?:string;type?:'button'|'submit'}){
 const cls=`night-button ${secondary?'night-button-outline':'night-button-primary'} ${className}`;
 return href?<Link className={cls} href={href}>{children}<ArrowRight size={17}/></Link>:<button type={type} className={cls} onClick={onClick} disabled={disabled}>{children}{!secondary&&<ArrowRight size={17}/>}</button>;
}
const links=[{href:'/home',label:'Home',icon:Home},{href:'/check-in',label:'Decide',icon:Utensils},{href:'/history',label:'History',icon:History},{href:'/preferences',label:'Settings',icon:Settings2}];
export function BottomNav(){const pathname=usePathname();return <nav className="night-navigation" aria-label="Main navigation">{links.map(({href,label,icon:Icon})=>{const selected=pathname===href||(href==='/check-in'&&['/recommendations','/alternatives','/sorted'].includes(pathname));return <Link key={href} href={href} aria-current={selected?'page':undefined} className={selected?'is-active':''}><Icon size={18} strokeWidth={selected?2.4:1.9}/><span>{label}</span></Link>})}</nav>}
export function AppFrame({children,back,eyebrow}:{children:ReactNode;back?:string;eyebrow?:string;wide?:boolean}){
 const router=useRouter();const pathname=usePathname();const showNav=pathname!=='/onboarding';
 return <div className="night-app"><div className="night-container"><header className="night-header"><Logo/><div className="night-desktop-nav">{showNav&&<BottomNav/>}</div><div className="night-header-end"><span className="night-header-tag">{eyebrow||'CLOCK OUT. CHOP IN.'}</span><Link href="/preferences" className="night-profile" aria-label="Preferences"><UserRound size={17}/></Link></div></header>
 {back&&<button className="night-back" type="button" onClick={()=>router.push(back)}><ArrowLeft size={18}/> Back</button>}
 <main className={`night-main night-page-${pathname.split('/').filter(Boolean)[0]||'welcome'}`}>{children}</main><footer className="night-footer"><span>Chop O&apos;Clock · One less decision after work.</span><span>Clock out. Chop in.</span></footer></div>{showNav&&<div className="night-mobile-nav"><BottomNav/></div>}</div>;
}
export function Eyebrow({children}:{children:ReactNode}){return <span className="night-eyebrow">{children}</span>}
export function FoodArt({className='',decorative=false,src='/food/after-work-table.webp'}:{className?:string;decorative?:boolean;src?:string}){return <div className={`night-food-art ${className}`}><Image src={src} fill alt={decorative?'':'Warm Nigerian rice and plantain dinner'} sizes="(max-width:720px) 100vw, 700px" className="night-cover"/></div>}
function photoForMeal(meal:Meal):string|null{
 // Only use the photograph for closely related rice/plantain meals; other meals receive a clearly labeled imagery fallback.
 const n=meal.name.toLowerCase();
 return n.includes('jollof')||((n.includes('rice')||n.includes('stew'))&&n.includes('plantain'))?'/food/after-work-table.webp':null;
}
/** Brand illustration by meal type. These are style art, not a picture of the exact dish. */
export function illustrationForMeal(meal:Meal):string{
 const n=`${meal.name} ${meal.ingredients.join(' ')}`.toLowerCase();
 if(meal.category==='buy')return '/illustrations/buy-food.svg';
 if(/noodle|pasta|spaghetti/.test(n))return '/illustrations/noodles.svg';
 if(/beans|plantain/.test(n))return '/illustrations/beans-plantain.svg';
 if(/bread|toast|sandwich/.test(n))return '/illustrations/bread-eggs.svg';
 return '/illustrations/chop-bowl.svg';
}
export function MealArt({meal,large=false}:{meal:Meal;large?:boolean}){
 const photo=photoForMeal(meal);
 return <div className={`night-meal-art ${large?'night-meal-art-large':''}`}>
 {photo?<Image src={photo} alt={`Representative serving photograph for ${meal.name}; toppings may vary`} fill sizes={large?'(max-width:800px) 100vw, 700px':'220px'} className="night-cover"/>:<div className="night-meal-illustration"><Image src={illustrationForMeal(meal)} alt="" aria-hidden="true" width={600} height={500} unoptimized/>{large&&<span className="night-illustration-label">ILLUSTRATION</span>}</div>}
 </div>;
}
export function MealMeta({meal}:{meal:Meal}){return <div className="night-meal-meta"><span><Clock3 size={15}/>{meal.category==='buy'?'Vendor time varies':`${meal.minutes} min`}</span><span><Sparkles size={15}/>{meal.category==='buy'?'No cooking':meal.activeMinutes<=6?'Very easy':meal.activeMinutes<=15?'Easy':'Some effort'}</span><span><Heart size={15}/>{meal.category==='buy'?'Buy':'Cook'}</span></div>}
export function Loading(){return <div className="night-loading" role="status"><span className="night-loading-ring" aria-hidden="true"/>Getting your evening ready...</div>}
export function Field({label,hint,children}:{label:string;hint?:string;children:ReactNode}){return <div className="form-field"><span className="field-label">{label}</span>{hint&&<span className="hint">{hint}</span>}{children}</div>}
