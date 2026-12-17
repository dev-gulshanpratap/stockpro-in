'use client';
import { useState } from 'react';
import { snapshot, restore, validate } from '@/lib/backup';
const origin = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) && publicKey.startsWith('sb_publishable_');
export function Backups({ watch }: { watch: string[] }) {
  const [login, auth] = useState<{ id: string; token: string } | null>(null),
    [message, status] = useState(''),
    [busy, lock] = useState(false);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    status('');
    try {
      await fn();
    } catch {
      status('Action failed. Check your backup file, browser storage or cloud login.');
    } finally {
      lock(false);
    }
  }
  function apply(data: any) {
    validate(data);
    if (
      confirm(
        'Replace this browser’s watchlist, paper portfolio, forecasts and alerts from this backup? Save your current copy first.',
      )
    ) {
      restore(data);
      location.reload();
    }
  }
  async function remote(path: string, method: string, body?: any) {
    const res = await fetch(origin + path, {
      method,
      headers: {
        apikey: publicKey,
        'Content-Type': 'application/json',
        ...(login ? { Authorization: 'Bearer ' + login.token } : {}),
        ...(path.startsWith('/rest') ? { Prefer: 'resolution=merge-duplicates,return=minimal' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw Error();
    return res;
  }
  return (
    <div className="space-y-2">
      <b>Workspace backup</b>
      <p className="hint">
        Includes your watchlist, paper account, alerts and forecast history. Keep your file private.
      </p>
      <div className="filters">
        <button
          disabled={busy}
          className="action"
          onClick={() =>
            run(async () => {
              const blob = new Blob([JSON.stringify(snapshot(watch))], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'StockProphet-backup.json';
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            })
          }
        >
          Save backup
        </button>
        <label className="cursor-pointer rounded-lg border py-2 px-3">
          Restore file
          <input
            type="file"
            className="sr-only"
            accept=".json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              if (file)
                run(async () => {
                  if (file.size > 3000000) throw Error();
                  apply(JSON.parse(await file.text()));
                });
            }}
          />
        </label>
      </div>
      {ready && (
        <details>
          <summary className="cursor-pointer py-2">Cloud sign-in &amp; sync</summary>
          <p className="hint">
            Manual sync with {new URL(origin).hostname}. Signing in keeps the access token in memory until
            sign-out, settings close or refresh.
          </p>
          {!login ? (
            <form
              className="grid gap-2 mt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const d = new FormData(form);
                form.reset();
                run(async () => {
                  const s = await (
                    await remote('/auth/v1/token?grant_type=password', 'POST', {
                      email: d.get('email'),
                      password: d.get('password'),
                    })
                  ).json();
                  if (!s?.user?.id || !s?.access_token) throw Error();
                  auth({ id: s.user.id, token: s.access_token });
                });
              }}
            >
              <input
                name="email"
                type="email"
                className="bg-secondary p-2 rounded"
                placeholder="Email"
                autoComplete="username"
                required
              />
              <input
                name="password"
                type="password"
                className="bg-secondary p-2 rounded"
                placeholder="Password"
                autoComplete="current-password"
                required
              />
              <button className="action" disabled={busy}>
                Sign in
              </button>
            </form>
          ) : (
            <div className="filters mt-2">
              <button
                disabled={busy}
                className="action"
                onClick={() =>
                  run(async () => {
                    if (
                      !confirm(
                        'Upload and replace the backup for this signed-in account, including paper trades and alert notes?',
                      )
                    )
                      return;
                    await remote('/rest/v1/sp_backups?on_conflict=owner_id', 'POST', {
                      owner_id: login.id,
                      payload: snapshot(watch),
                      updated_at: new Date().toISOString(),
                    });
                    status('Cloud copy saved.');
                  })
                }
              >
                Upload
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const list = await (
                      await remote(
                        '/rest/v1/sp_backups?select=payload&owner_id=eq.' + encodeURIComponent(login.id),
                        'GET',
                      )
                    ).json();
                    if (!list.length) {
                      status('No cloud copy found.');
                      return;
                    }
                    apply(list[0].payload);
                  })
                }
              >
                Restore cloud copy
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    try {
                      await remote('/auth/v1/logout?scope=local', 'POST');
                    } finally {
                      auth(null);
                    }
                  })
                }
              >
                Sign out
              </button>
            </div>
          )}
        </details>
      )}
      {message && (
        <p role="status" className="hint">
          {message}
        </p>
      )}
    </div>
  );
}
