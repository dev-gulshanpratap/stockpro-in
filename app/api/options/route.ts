import { NextResponse } from 'next/server';
import { upstoxData } from '@/lib/upstox-service';
import { optionSummary } from '@/lib/options';
export const dynamic = 'force-dynamic';
const indices = { 'NIFTY 50': 'NSE_INDEX|Nifty 50', 'BANK NIFTY': 'NSE_INDEX|Nifty Bank' };
const expiries = new Map<string, { dates: string[]; until: number }>();
async function getChain(symbol: string, key: string, requested: string | null) {
  const local = new Date(Date.now() + 19800000);
  const today = local.toISOString().slice(0, 10);
  const afterHours = local.getUTCHours() * 60 + local.getUTCMinutes() >= 930;
  let calendar = expiries.get(key);
  if (!calendar || Date.now() > calendar.until) {
    const contracts = await upstoxData('v2/option/contract', { instrument_key: key });
    if (!Array.isArray(contracts)) return null;
    const dates = Array.from(
      new Set<string>(contracts.map((c) => c.expiry).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e))),
    ).sort();
    calendar = { dates, until: Date.now() + 900000 };
    expiries.set(key, calendar);
  }
  const dates = calendar.dates.filter((x) => x > today || (x === today && !afterHours)).slice(0, 6);
  const expiry = requested || dates[0];
  if (!expiry || !dates.includes(expiry)) return null;
  const data = await upstoxData('v2/option/chain', { instrument_key: key, expiry_date: expiry });
  const chain = optionSummary(symbol, key, expiry, data);
  return chain ? { ...chain, dates } : null;
}
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const name = params.get('index') || 'NIFTY 50';
  if (name !== 'NIFTY 50' && name !== 'BANK NIFTY')
    return NextResponse.json({ error: 'Unsupported index' }, { status: 400 });
  const chain = await getChain(name, indices[name], params.get('expiry'));
  return NextResponse.json({ chain });
}
