'use client';
import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, MailCheck, RotateCcw } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Button, Loading, Logo } from '@/components/ui';

const RESEND_SECONDS = 60;
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

function SignupInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, authReady, authRequired, user, signUp, signIn } = useApp();
  const [mode, setMode] = useState<'signup' | 'signin'>(params.get('mode') === 'signin' ? 'signin' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => { if (authReady && user) router.replace('/home'); }, [authReady, user, router]);
  useEffect(() => { if (!authRequired && ready) router.replace('/onboarding'); }, [authRequired, ready, router]);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  if (!ready || !authReady || user || !authRequired) return <Loading />;

  const isSignup = mode === 'signup';
  const canSend = validEmail(email) && (!isSignup || name.trim().length > 0) && !busy && wait <= 0;
  const send = async () => {
    if (!canSend) return;
    setBusy(true); setError('');
    try {
      if (isSignup) await signUp(name, email); else await signIn(email);
      setSentTo(email.trim()); setWait(RESEND_SECONDS);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const switchMode = (next: 'signup' | 'signin') => { setMode(next); setError(''); router.replace(next === 'signin' ? '/signup?mode=signin' : '/signup'); };

  return <main className="night-welcome night-signup">
    <div className="night-welcome-photo"><Image src="/food/after-work-table.webp" alt="" fill priority sizes="100vw" className="night-cover" /></div>
    <div className="night-welcome-inner">
      <header><Logo big /><span>ONE LESS DECISION AFTER WORK</span></header>
      <div className="night-signup-card">
        {sentTo ? <section aria-live="polite">
          <span className="night-signup-icon"><MailCheck size={26} /></span>
          <h1>Check your email.</h1>
          <p>We sent a sign-in link to <strong>{sentTo}</strong>. Open it on <strong>this phone or computer</strong> to continue.</p>
          <p className="night-signup-small">No email after a minute? Check spam or promotions.</p>
          {error && <p className="night-error" role="alert">{error}</p>}
          <button type="button" className="night-button night-button-outline night-full" disabled={wait > 0 || busy} onClick={() => void send()}>
            <RotateCcw size={16} /> {wait > 0 ? `Resend in ${wait}s` : busy ? 'Sending…' : 'Resend link'}
          </button>
          <button type="button" className="night-signup-switch" onClick={() => { setSentTo(''); setWait(0); setError(''); }}>Use a different email</button>
        </section> : <form onSubmit={e => { e.preventDefault(); void send(); }} noValidate>
          <Link href="/" className="night-signup-back"><ArrowLeft size={16} /> Back</Link>
          <span className="night-kicker">{isSignup ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</span>
          <h1>{isSignup ? <>Let&apos;s get you<br /><em>sorted.</em></> : <>Sign in to<br /><em>Chop O&apos;Clock.</em></>}</h1>
          <p>{isSignup ? 'Your settings and dinner history stay safe, on every device. No password needed.' : 'We’ll email you a link. No password needed.'}</p>
          {isSignup && <label className="night-signup-field"><span>What should we call you?</span>
            <input className="text-input" autoComplete="given-name" maxLength={50} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" /></label>}
          <label className="night-signup-field"><span>Email</span>
            <input className="text-input" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email" /></label>
          {error && <p className="night-error" role="alert">{error}{/create one/i.test(error) && <> <button type="button" className="night-signup-inline" onClick={() => switchMode('signup')}>Create an account</button></>}</p>}
          <Button type="submit" className="night-full" disabled={!canSend}>{busy ? 'Sending…' : isSignup ? 'Create my account' : 'Email me a sign-in link'}</Button>
          <p className="night-signup-small">{isSignup ? <>Already have an account? <button type="button" className="night-signup-inline" onClick={() => switchMode('signin')}>Sign in</button></> : <>New here? <button type="button" className="night-signup-inline" onClick={() => switchMode('signup')}>Create an account</button></>}</p>
        </form>}
      </div>
    </div>
  </main>;
}

export default function SignupPage() {
  return <Suspense fallback={<Loading />}><SignupInner /></Suspense>;
}
