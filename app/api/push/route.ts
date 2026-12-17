import { timingSafeEqual } from 'node:crypto';
import { sendNotification } from 'web-push';
import { getInstrumentKey, marketBatch, usableCredential } from '@/lib/upstox-service';
import { calendar } from '@/lib/calendar';
import { schedule } from '@/lib/sessions';
import { eligible, trustedSubscription, type PushRule } from '@/lib/push-rules';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;
const origin = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const admin = process.env.SUPABASE_SECRET_KEY || '';
const secret = process.env.SP_ALERT_CRON_SECRET || '';
const vapidDetails = {
  publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '',
  privateKey: process.env.VAPID_PRIVATE_KEY || '',
  subject: process.env.VAPID_SUBJECT || '',
};
const ready = () =>
  !!(
    usableCredential(process.env.UPSTOX_ACCESS_TOKEN) &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) &&
    admin.startsWith('sb_secret_') &&
    secret.length >= 32 &&
    vapidDetails.publicKey.length === 87 &&
    vapidDetails.privateKey.length === 43 &&
    /^(mailto:|https:\/\/)/.test(vapidDetails.subject)
  );
export function GET(req: Request) {
  const s = new URL(req.url).searchParams.get('symbol') || '';
  return Response.json(
    { configured: ready(), supported: /^[A-Z0-9^][A-Z0-9^&_.-]{0,47}$/.test(s) && !!getInstrumentKey(s) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
async function db(path: string, method: string, body: object) {
  const r = await fetch(origin + '/rest/v1/' + path, {
    method,
    headers: { apikey: admin, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(body),
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(4500),
  });
  if (!r.ok) throw Error('Storage unavailable');
  return r.json();
}
type Claimed = PushRule & { subscription: unknown; lease: string };
export async function POST(req: Request) {
  const given = Buffer.from(req.headers.get('authorization') || ''),
    expected = Buffer.from('Bearer ' + secret);
  if (secret.length < 32 || given.length !== expected.length || !timingSafeEqual(given, expected))
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (!ready()) return Response.json({ error: 'Configuration incomplete' }, { status: 503 });
  const now = Date.now();
  if (schedule(now, 'NSE').status !== 'open') return Response.json({ checked: 0, closed: true });
  try {
    const days = await calendar();
    const rows: Claimed[] = await db('rpc/sp_claim_push', 'POST', {});
    if (!rows.length) return Response.json({ checked: 0 });
    const quotes = await marketBatch([...new Set(rows.map((r) => r.symbol))]);
    let sent = 0,
      expired = 0,
      failed = 0;
    const finish = async (r: Claimed, state: string) =>
      db(
        'sp_push_rules?id=eq.' + encodeURIComponent(r.id) + '&lease=eq.' + encodeURIComponent(r.lease),
        'PATCH',
        { state, lease: null, lease_until: null },
      );
    await Promise.all(
      rows.map(async (r) => {
        if (!trustedSubscription(r.subscription) || !getInstrumentKey(r.symbol)) {
          await finish(r, 'expired');
          expired++;
          return;
        }
        const q = quotes.get(r.symbol);
        if (!q || !eligible(r, q, Date.now(), days)) return;
        let state = 'sent';
        try {
          await sendNotification(
            r.subscription,
            JSON.stringify({
              id: r.id,
              symbol: r.symbol,
              price: q.current_price,
              side: r.side,
              target: r.target,
              at: q.quoted_at,
            }),
            { TTL: 120, urgency: 'high', vapidDetails, timeout: 5500, topic: r.id.replaceAll('-', '') },
          );
          sent++;
        } catch (err) {
          if ([404, 410].includes(Number((err as { statusCode?: number }).statusCode))) {
            state = 'expired';
            expired++;
          } else {
            failed++;
            return;
          }
        }
        await finish(r, state);
      }),
    );
    return Response.json(
      { checked: rows.length, quotes: quotes.size, sent, expired, failed },
      { status: failed ? 502 : 200 },
    );
  } catch {
    return Response.json({ error: 'Alert check failed' }, { status: 503 });
  }
}
