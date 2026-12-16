'use client';
import { useEffect, useSyncExternalStore } from 'react';

// Network status is an external browser store, not component-owned state.
function subscribeToNetworkStatus(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}
function readNetworkStatus() { return !navigator.onLine; }
function serverNetworkStatus() { return false; }

export function PwaRegister() {
  const offline = useSyncExternalStore(subscribeToNetworkStatus, readNetworkStatus, serverNetworkStatus);
  useEffect(() => {

    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'development') {
        // Older versions of the app cached navigation pages. Do not let a stale
        // service worker intercept routes or Next.js hot reload during development.
        void navigator.serviceWorker.getRegistrations()
          .then((registrations) => Promise.all(registrations
            .filter((r) => r.scope.startsWith(window.location.origin + '/'))
            .map((r) => r.unregister())))
          .catch(() => undefined);
        if ('caches' in window) {
          void window.caches.keys().then((keys) => Promise.all(keys
            .filter((k) => k.startsWith('chop-oclock-'))
            .map((k) => window.caches.delete(k)))).catch(() => undefined);
        }
      } else {
        void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
      }
    }
  }, []);
  return offline
    ? <div className="offline-banner" role="status">You’re offline. Dinner choices saved here will stay on this device.</div>
    : null;
}
