'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
export default function AppError({error,reset}:{error:Error&{digest?:string};reset:()=>void}) {
  useEffect(()=>{console.error('Chop O\'Clock render error',error);},[error]);
  return <main className="empty-state"><span style={{fontSize:58}}>🥹</span><h1>Small wahala. We&apos;re on it.</h1><p>Something didn&apos;t load. Your locally saved preferences and dinner history are still on this device.</p><button className="btn btn-primary" onClick={reset}><RefreshCw size={19}/> Try again</button><p><Link href="/home" className="plain-action">Go home instead</Link></p></main>;
}
