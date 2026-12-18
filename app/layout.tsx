import type { Metadata, Viewport } from 'next';
import { AppProvider } from '@/components/app-provider';
import { PwaRegister } from '@/components/pwa-register';
import { AuthGate } from '@/components/auth-gate';
import './brand-tokens.css';
import './globals.css';
import './studio.css';
import './night.css';

// Load fonts in the browser instead of fetching them during Next.js compilation.
// If Google Fonts is unreachable, the app still starts using system fallbacks.
export const metadata: Metadata = {
  title: "Chop O'Clock — Clock out. Chop in.",
  description: 'One less decision after work. Find a realistic Nigerian dinner in seconds.',
  applicationName: "Chop O'Clock",
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: "Chop O'Clock" },
  icons: { icon: '/favicon.png', apple: '/icons/icon-192.png' },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#013E37',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">

      <body>
        <AppProvider><PwaRegister /><AuthGate>{children}</AuthGate></AppProvider>
      </body>
    </html>
  );
}
