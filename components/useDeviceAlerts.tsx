'use client';
import { useState, useEffect } from 'react';
import type { PriceAlert } from './PriceAlerts';
import { schedule, type Holiday } from '@/lib/sessions';
import type { StockSummary } from '@/lib/types';
import { eligible } from '@/lib/push-rules';
import { ist } from '@/lib/quote';
const key = 'stockprophet_price_alerts';
const setting = 'sp_device_31';
function read(): PriceAlert[] {
  const rows = JSON.parse(localStorage.getItem(key) || '[]');
  if (!Array.isArray(rows)) throw Error();
  return rows;
}
export function useDeviceAlerts(active: boolean, days: Holiday[]) {
  const [enabled, enable] = useState(false),
    [note, say] = useState('');
  useEffect(() => {
    try {
      enable(
        'Notification' in window &&
          Notification.permission === 'granted' &&
          localStorage.getItem(setting) === 'on',
      );
    } catch {}
  }, []);
  useEffect(() => {
    if (!enabled || !active) return;
    let stopped = false,
      running = false;
    const check = async () => {
      if (stopped || !document.hidden || !navigator.onLine || Notification.permission !== 'granted') return;
      const symbols = [
        ...new Set(
          read()
            .filter(
              (r) =>
                r &&
                !r.triggered &&
                typeof r.symbol === 'string' &&
                /^([A-Z0-9&_.-]{1,45}\.(NS|BO)|\^[A-Z0-9]{1,20})$/.test(r.symbol) &&
                schedule(Date.now(), r.symbol, days).status === 'open',
            )
            .map((r) => r.symbol),
        ),
      ].slice(0, 40);
      if (!symbols.length) return;
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.active) throw Error();
      const res = await fetch('/api/watch?symbols=' + encodeURIComponent(symbols.join(',')), {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error();
      const quotes: StockSummary[] = await res.json();
      if (stopped || !document.hidden || localStorage.getItem(setting) !== 'on') return;
      for (const r of read()) {
        if (stopped || !document.hidden || !r || r.triggered || !symbols.includes(r.symbol)) continue;
        const q = quotes.find((x) => x.symbol === r.symbol);
        if (
          !q ||
          !eligible(
            {
              symbol: r.symbol,
              state: 'armed',
              id: r.id,
              slot: 0,
              side: r.condition,
              target: r.targetPrice,
              checked_at: null,
            },
            q,
            Date.now(),
            days,
          )
        )
          continue;
        if (!read().some((a) => a?.id === r.id && !a.triggered)) continue;
        await reg.showNotification(r.symbol + ' · Price alert', {
          body: '₹' + q.current_price.toFixed(2) + ' · ' + ist(q.quoted_at),
          tag: 'local-' + r.id,
          icon: '/stock-192.png',
          data: { symbol: r.symbol },
        });
        const next = read().map((x) => (x?.id === r.id ? { ...x, triggered: true } : x));
        localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new Event('sp-alerts'));
      }
      if (!stopped) say('');
    };
    const tick = async () => {
      if (running || !document.hidden) return;
      running = true;
      try {
        if (navigator.locks)
          await navigator.locks.request('sp-device-alerts', { ifAvailable: true }, async (l) => {
            if (l) await check();
          });
        else await check();
      } catch {
        if (!stopped) say('Background check unavailable. Verify your permissions and connection.');
      } finally {
        running = false;
      }
    };
    const interval = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      stopped = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [active, enabled, days]);
  async function toggle() {
    try {
      if (enabled) {
        localStorage.removeItem(setting);
        enable(false);
        say('');
        return;
      }
      if (!('Notification' in window && 'serviceWorker' in navigator)) {
        say('Notifications are unavailable in this browser.');
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        say('Site notifications are blocked.');
        return;
      }
      if (!(await navigator.serviceWorker.getRegistration())?.active) {
        say('Reload the production app to activate the service worker.');
        return;
      }
      localStorage.setItem(setting, 'on');
      enable(true);
      say('');
    } catch {
      say('Could not enable notifications. Check site permissions.');
    }
  }
  return (
    <section className="cloud-card mb-4 space-y-2 text-sm">
      <h4 className="font-semibold">Local notifications</h4>
      <p className="hint">
        Checks the first 40 symbols with active local alerts while this tab is in the background and refresh
        is on. No account needed. Browsers can suspend checks. Stock and price may appear on the lock screen.
      </p>
      <button className="action" aria-pressed={enabled} onClick={toggle}>
        {enabled ? 'Turn off tab notifications' : 'Enable tab notifications'}
      </button>
      {note && (
        <div role="status" className="hint">
          {note}
        </div>
      )}
    </section>
  );
}
