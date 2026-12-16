import Link from 'next/link';
export default function NotFound() { return <main className="empty-state"><span style={{fontSize:62}}>🍲</span><h1>Nothing cooking here.</h1><p>This page isn&apos;t on the menu. Let&apos;s find your dinner.</p><Link href="/home" className="btn btn-primary">Back home</Link></main>; }
