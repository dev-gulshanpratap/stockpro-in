'use client';
import { useState } from 'react';
import { Cloud as CloudIcon, CloudCheck, RefreshCw } from 'lucide-react';
import { cloudReady, type Cloud } from '@/hooks/use-cloud';
export function CloudAccount({ cloud: c }: { cloud: Cloud }) {
  const [create, mode] = useState(false),
    [pending, wait] = useState(false),
    [note, say] = useState('');
  return (
    <section className="cloud-card space-y-3">
      <h4 className="flex gap-2 items-center font-semibold">
        {c.connected ? <CloudCheck size={17} /> : <CloudIcon size={17} />} Account &amp; watchlist
      </h4>
      {!cloudReady ? (
        <p className="hint">
          Local mode. The site owner can activate sign-in and watchlist sync with the Supabase setup in the
          release guide.
        </p>
      ) : c.loading ? (
        <p>Checking session…</p>
      ) : !c.id ? (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const values = new FormData(form);
            wait(true);
            say('');
            form.reset();
            try {
              const signed = await c.auth(
                String(values.get('email')).trim(),
                String(values.get('password')),
                create,
              );
              if (!signed) {
                mode(false);
                say('Check your email to confirm your account, then sign in.');
              }
            } catch {
              say(
                create
                  ? 'Could not create an account. Check sign-up availability or try signing in.'
                  : 'Could not sign in. Check your email, confirmation and password.',
              );
            } finally {
              wait(false);
            }
          }}
        >
          <input
            type="email"
            required
            name="email"
            autoComplete="username"
            placeholder="Email"
            aria-label="Account email"
          />
          <input
            type="password"
            name="password"
            required
            minLength={create ? 8 : 1}
            autoComplete={create ? 'new-password' : 'current-password'}
            placeholder={create ? 'Password (8+ characters)' : 'Password'}
            aria-label="Account password"
          />
          <div className="filters">
            <button className="action" disabled={pending}>
              {create ? 'Create account' : 'Sign in'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                say('');
                mode(!create);
              }}
            >
              {create ? 'Back to sign in' : 'New account'}
            </button>
          </div>
          <p className="hint">
            Your session lasts in this tab. Only your watchlist syncs automatically after you enable it. Local
            records remain on this browser.
          </p>
        </form>
      ) : (
        <>
          <p className="text-xs break-all">{c.email}</p>
          <p className="hint">
            {c.connected
              ? 'Cloud list active. Edits sync on save and other devices refresh every 30 seconds while visible. Your local list stays separate.'
              : 'Use the existing account list or start it with this browser’s watchlist. The local list stays on this device.'}
          </p>
          <div className="filters">
            {c.connected ? (
              <>
                <button className="action" disabled={c.busy} onClick={() => c.sync('pull')}>
                  <RefreshCw size={14} />
                  Sync now
                </button>
                <button onClick={() => c.pause()}>Use local list</button>
              </>
            ) : (
              <button className="action" disabled={c.busy} onClick={() => c.sync('init')}>
                Enable watchlist sync
              </button>
            )}
            <button
              disabled={pending}
              onClick={async () => {
                wait(true);
                say('');
                try {
                  await c.signOut();
                } catch {
                  say('Sign out failed. Reconnect and retry.');
                } finally {
                  wait(false);
                }
              }}
            >
              Sign out
            </button>
          </div>
          <p className="hint">
            Remove background alerts before signing out on shared devices. Signing out does not cancel them.
          </p>
        </>
      )}
      {(c.error || note) && (
        <p role="status" className="text-amber-300 text-xs">
          {c.error || note}
        </p>
      )}
    </section>
  );
}
