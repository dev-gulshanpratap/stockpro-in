'use client';
import { useEffect, useState, useRef } from 'react';
import type { AuthClient, Session } from '@supabase/auth-js';

const origin = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
export const cloudReady =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) && key.startsWith('sb_publishable_');
let instance: InstanceType<typeof AuthClient> | undefined;
async function client() {
  if (!cloudReady) throw Error('Cloud unavailable');
  const { AuthClient } = await import('@supabase/auth-js');
  return (instance ??= new AuthClient({
    url: origin + '/auth/v1',
    headers: { apikey: key },
    storageKey: 'sp31-' + new URL(origin).hostname,
    storage: sessionStorage,
    persistSession: true,
    detectSessionInUrl: false,
    autoRefreshToken: true,
  }));
}

export function useCloud(local: string[]) {
  const [session, setSession] = useState<Session | null>(null);
  const [online, list] = useState<string[] | null>(null);
  const [busy, wait] = useState(false),
    [error, notice] = useState('');
  const [loading, initial] = useState(cloudReady);
  const epoch = useRef(0),
    lock = useRef(false);
  const owner = useRef('');
  const id = session?.user.id || '';
  const syncKey = 'sp_sync_31:' + id;
  function detach() {
    epoch.current++;
    list(null);
    lock.current = false;
    wait(false);
    notice('');
  }
  useEffect(() => {
    if (!cloudReady) return;
    let stop = false,
      unsubscribe = () => {};
    client()
      .then((c) => {
        if (stop) return;
        const { data } = c.onAuthStateChange((_event, s) => {
          if (stop) return;
          const next = s?.user.id || '';
          if (next !== owner.current) {
            detach();
            owner.current = next;
          }
          setSession(s);
          initial(false);
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => {
        initial(false);
        notice('Allow browser session storage to sign in.');
      });
    return () => {
      stop = true;
      unsubscribe();
    };
  }, []);
  async function auth(email: string, password: string, register: boolean) {
    const c = await client();
    const res = register
      ? await c.signUp({ email, password })
      : await c.signInWithPassword({ email, password });
    if (res.error) throw Error();
    return !!res.data.session;
  }
  async function signOut() {
    const res = await (await client()).signOut({ scope: 'local' });
    if (res.error) throw Error();
    sessionStorage.removeItem(syncKey);
    detach();
  }
  // Keep the API host fixed; never attach tokens to an arbitrary destination.
  async function remote(path: string, method = 'GET', body?: unknown) {
    if (!id || !path.startsWith('/rest/v1/')) throw Error();
    const current = (await (await client()).getSession()).data.session;
    if (!current || current.user.id !== id || owner.current !== id) throw Error();
    const res = await fetch(origin + path, {
      method,
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + current.access_token,
        'Content-Type': 'application/json',
        ...(path.includes('sp_backups') && method === 'POST'
          ? { Prefer: 'resolution=merge-duplicates,return=minimal' }
          : method === 'DELETE'
            ? { Prefer: 'return=representation' }
            : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(11000),
    });
    if (!res.ok || owner.current !== id) throw Error();
    return res;
  }
  async function sync(action: 'init' | 'pull' | 'add' | 'remove', stock = '') {
    if (!id || lock.current || id !== owner.current) return;
    const gen = epoch.current;
    lock.current = true;
    wait(true);
    try {
      const resp = await remote('/rest/v1/rpc/sp_watch', 'POST', {
        op: action,
        ticker: stock,
        seed: action === 'init' ? local : [],
      });
      const symbols = await resp.json();
      if (gen !== epoch.current) return;
      if (
        !Array.isArray(symbols) ||
        symbols.length > 250 ||
        !symbols.every((s) => typeof s === 'string' && /^[A-Z0-9^][A-Z0-9^&_.-]{0,47}$/.test(s))
      )
        throw Error();
      sessionStorage.setItem(syncKey, 'on');
      list(symbols);
      notice('');
    } catch {
      if (gen === epoch.current)
        notice(
          action === 'pull'
            ? 'Sync unavailable. Reconnect to retry.'
            : 'Cloud change not confirmed. Check the connection, setup and 250-stock limit.',
        );
    } finally {
      if (gen === epoch.current) {
        lock.current = false;
        wait(false);
      }
    }
  }
  function pause() {
    sessionStorage.removeItem(syncKey);
    detach();
  }
  useEffect(() => {
    if (!id) return;
    const update = () => {
      if (document.visibilityState === 'visible' && sessionStorage.getItem(syncKey) === 'on')
        void sync('pull');
    };
    update();
    const timer = setInterval(update, 30000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('online', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('online', update);
    };
  }, [id]);
  return {
    id,
    email: session?.user.email,
    auth,
    signOut,
    remote,
    sync,
    pause,
    busy,
    loading,
    error,
    watch: online ?? local,
    connected: online !== null,
  };
}
export type Cloud = ReturnType<typeof useCloud>;
