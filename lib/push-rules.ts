import type { StockSummary } from './types';
import { feedState } from './quote';
import { schedule, type Holiday } from './sessions';
export type PushRule = {
  id: string;
  symbol: string;
  side: 'ABOVE' | 'BELOW';
  target: number;
  state: 'armed' | 'sent' | 'expired';
  slot: number;
  checked_at: string | null;
};
export function eligible(r: PushRule, q: StockSummary | undefined, now: number, days: Holiday[]) {
  if (
    !q ||
    r.state !== 'armed' ||
    q.symbol !== r.symbol ||
    !Number.isFinite(r.target) ||
    r.target <= 0 ||
    !Number.isFinite(q.current_price) ||
    q.current_price <= 0 ||
    feedState(q, true, false, now) !== 'Live' ||
    schedule(now, r.symbol, days).status !== 'open'
  )
    return false;
  return r.side === 'ABOVE' ? q.current_price >= r.target : r.side === 'BELOW' && q.current_price <= r.target;
}
// Never pass arbitrary user URLs to a server network client.
export function trustedSubscription(
  s: unknown,
): s is { endpoint: string; keys: { auth: string; p256dh: string } } {
  try {
    const x = s as { endpoint: string; keys: { auth: string; p256dh: string } };
    if (
      typeof x.endpoint !== 'string' ||
      x.endpoint.length > 2048 ||
      typeof x.keys?.auth !== 'string' ||
      typeof x.keys.p256dh !== 'string'
    )
      return false;
    const url = new URL(x.endpoint);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.hash ||
      url.href !== x.endpoint ||
      url.pathname.length < 2
    )
      return false;
    const ok =
      ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(
        url.hostname,
      ) ||
      /^[a-z0-9-]+\.notify\.windows\.com$/.test(url.hostname) ||
      /^[a-z0-9-]+\.push\.apple\.com$/.test(url.hostname);
    return ok && /^[a-zA-Z0-9_-]{22}$/.test(x.keys.auth) && /^[a-zA-Z0-9_-]{87}$/.test(x.keys.p256dh);
  } catch {
    return false;
  }
}
