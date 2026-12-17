'use client';
import { useState, useEffect } from 'react';
import { Download, WifiOff } from 'lucide-react';
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
export function useInstall() {
  const [prompt, capture] = useState<InstallEvent | null>(null);
  const [installed, standalone] = useState(false),
    [offline, connection] = useState(false),
    [hint, note] = useState('');
  useEffect(() => {
    const inspect = () => connection(!navigator.onLine);
    const saved = () => {
      standalone(true);
      capture(null);
    };
    const found = (e: Event) => {
      e.preventDefault();
      capture(e as InstallEvent);
    };
    inspect();
    if (
      matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      saved();
    window.addEventListener('beforeinstallprompt', found);
    window.addEventListener('appinstalled', saved);
    window.addEventListener('offline', inspect);
    window.addEventListener('online', inspect);
    return () => {
      window.removeEventListener('offline', inspect);
      window.removeEventListener('online', inspect);
      window.removeEventListener('beforeinstallprompt', found);
      window.removeEventListener('appinstalled', saved);
    };
  }, []);
  return {
    offline,
    banner: offline ? (
      <div role="alert" className="notice">
        <WifiOff size={15} className="inline" /> Offline · Displayed prices may be outdated. Reconnect to
        refresh.
      </div>
    ) : null,
    panel: (
      <div className="space-y-2">
        <b>StockProphet India · v3.1.0</b>
        {installed ? (
          <p className="hint">App installed</p>
        ) : prompt ? (
          <button
            className="action"
            onClick={async () => {
              try {
                await prompt.prompt();
                const result = await prompt.userChoice;
                if (result.outcome === 'accepted') note('Install requested.');
              } catch {
                note('Use the browser menu to install.');
              } finally {
                capture(null);
              }
            }}
          >
            <Download size={15} /> Install StockProphet
          </button>
        ) : (
          <p className="hint">
            On iPhone, use Share → Add to Home Screen. On Android or desktop, use Install app in the browser
            menu when available.
          </p>
        )}
        {hint && <small role="status">{hint}</small>}
      </div>
    ),
  };
}
