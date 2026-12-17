'use client';
import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import type { Cloud } from '@/hooks/use-cloud';
import { cloudReady } from '@/hooks/use-cloud';
import { trustedSubscription, type PushRule } from '@/lib/push-rules';
import { ist } from '@/lib/quote';
const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
export function BackgroundAlerts({
  cloud: c,
  symbol,
  price,
  settings,
}: {
  cloud: Cloud;
  symbol: string;
  price: number;
  settings: () => void;
}) {
  const [amount, change] = useState((price * 1.015).toFixed(2)),
    [side, condition] = useState('ABOVE');
  const [rules, show] = useState<PushRule[]>([]),
    [message, say] = useState(''),
    [busy, lock] = useState(false);
  const [config, set] = useState<{ configured: boolean; supported: boolean } | null>(null);
  const [loaded, done] = useState(false);
  const supported =
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'Notification' in window &&
    'PushManager' in window &&
    'serviceWorker' in navigator;
  async function reload() {
    const data = await (
      await c.remote('/rest/v1/sp_push_rules?select=id,slot,symbol,side,target,state,checked_at&order=slot')
    ).json();
    show(data);
    done(true);
  }
  useEffect(() => {
    if (!c.id) return;
    fetch('/api/push?symbol=' + encodeURIComponent(symbol), { cache: 'no-store' })
      .then((r) => r.json())
      .then(set)
      .catch(() => say('Could not check server configuration.'));
    reload().catch(() => say('Could not load background rules. Check the database setup or sign in again.'));
  }, [c.id, symbol]);
  async function add() {
    if (busy || !loaded || !config?.configured || !config.supported || !supported) return;
    lock(true);
    say('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        say('Notifications blocked. Change the site permission to enable them.');
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.active) {
        say('Service worker is not ready yet. Reload the installed production app.');
        return;
      }
      const subscription =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: Uint8Array.from(
            atob(vapid.replace(/-/g, '+').replace(/_/g, '/') + '='),
            (s) => s.charCodeAt(0),
          ),
        }));
      const value = subscription.toJSON();
      if (!trustedSubscription(value)) {
        say('This push provider is not supported. Try Chrome, Edge, Safari or Firefox.');
        return;
      }
      const slot = Array.from({ length: 12 }, (_, i) => i + 1).find((x) => !rules.some((r) => r.slot === x));
      if (!slot) return;
      await c.remote('/rest/v1/sp_push_rules', 'POST', {
        slot,
        symbol,
        side,
        target: +amount,
        subscription: value,
      });
      await reload();
      say('Rule saved. Check the last scan time during market hours.');
    } catch {
      say('Could not confirm the rule. Check permission, setup and reload before retrying.');
    } finally {
      lock(false);
    }
  }
  async function remove(id: string) {
    lock(true);
    say('');
    try {
      await c.remote('/rest/v1/sp_push_rules?id=eq.' + encodeURIComponent(id), 'DELETE');
      await reload();
      say('Rule removed.');
    } catch {
      say('Could not confirm removal. Refresh the rule list.');
    } finally {
      lock(false);
    }
  }
  return (
    <section className="cloud-card space-y-3 text-sm">
      <h4 className="flex items-center gap-2 font-semibold">
        <BellRing size={16} />
        Background price alerts
      </h4>
      <p className="hint">
        Separate one-time rules for this device. The server checks fresh Upstox quotes during regular hours
        even when the tab is closed. Brief moves can be missed. Notifications may appear on your lock screen.
      </p>
      {!cloudReady || !vapid ? (
        <p className="hint">
          Server push needs Supabase, Web Push keys and the scheduled job. The local alerts above still work
          while this chart is open.
        </p>
      ) : !c.id ? (
        <button className="action" onClick={settings}>
          Sign in for background alerts
        </button>
      ) : !supported ? (
        <p className="hint">Web Push unavailable. On iPhone, open the installed app from the Home Screen.</p>
      ) : !config ? (
        <p className="hint">Checking setup…</p>
      ) : !config.configured ? (
        <p className="hint">The server does not have all alert keys configured.</p>
      ) : !config.supported ? (
        <p className="hint">This symbol has no supported Upstox instrument.</p>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <b>{symbol}</b>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Background condition"
              value={side}
              onChange={(e) => condition(e.target.value)}
            >
              <option value="ABOVE">At or above</option>
              <option value="BELOW">At or below</option>
            </select>
            <input
              aria-label="Background price"
              type="number"
              min=".01"
              max="1000000000"
              step=".01"
              required
              value={amount}
              onChange={(e) => change(e.target.value)}
            />
          </div>
          <button className="action" disabled={busy || !loaded || rules.length >= 12}>
            Enable background alert
          </button>
          <p className="hint">
            Saves the symbol, condition, price and device subscription to your account. Remove rules to free
            slots.
          </p>
        </form>
      )}
      {c.id && vapid && (
        <div>
          <div className="flex justify-between gap-2">
            <b>Account rules · {rules.length}/12</b>
            <button
              className="text-violet-300"
              disabled={busy}
              onClick={() => {
                say('');
                reload().catch(() => say('Refresh failed.'));
              }}
            >
              Refresh rules
            </button>
          </div>
          {rules.map((r) => (
            <div key={r.id} className="flex justify-between items-center border-t py-2 gap-2 text-xs">
              <span>
                {r.symbol} {r.side === 'BELOW' ? '≤' : '≥'} ₹{r.target} · {r.state}
                <small className="block text-muted-foreground">
                  {r.checked_at ? 'Last scan ' + ist(Date.parse(r.checked_at)) : 'Waiting for first scan'}
                </small>
              </span>
              <button className="text-rose-300" disabled={busy} onClick={() => remove(r.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
