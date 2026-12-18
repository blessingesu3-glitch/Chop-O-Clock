'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase/client';
import { AppFrame, Button } from '@/components/ui';
export default function Callback(){
  const router=useRouter();const [message,setMessage]=useState('Signing you in...');
  useEffect(()=>{(async()=>{const client=getSupabase();if(!client){setMessage('Cloud login is not set up.');return;}const url=new URL(window.location.href);const code=url.searchParams.get('code');
    if(code){const {error}=await client.auth.exchangeCodeForSession(code);if(error){setMessage(error.message);return;}}
    else if(window.location.hash){const hash=new URLSearchParams(window.location.hash.slice(1));const access=hash.get('access_token');const refresh=hash.get('refresh_token');if(access&&refresh){const {error}=await client.auth.setSession({access_token:access,refresh_token:refresh});if(error){setMessage(error.message);return;}}}
    const {data}=await client.auth.getUser();if(data.user)router.replace('/home');else setMessage('Sign-in link expired or invalid. Request a new link from the sign-in page.');
  })();},[router]);
  return <AppFrame><div className="empty-state"><h1>Checking your sign-in...</h1><p>{message}</p><Button href="/signup?mode=signin">Back to sign in</Button></div></AppFrame>;
}
