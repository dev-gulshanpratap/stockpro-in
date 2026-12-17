import { indexClose } from '@/lib/index-close';
import { MARKET_INDICES } from '@/lib/stocks-db';
import { marketBatch } from '@/lib/upstox-service';
import { getStockSummary } from '@/lib/yahoo-service';
export const dynamic = 'force-dynamic';
let saved: { until: number; data: Promise<any[]> } | undefined;
async function read() {
  const batch = marketBatch(MARKET_INDICES.map((i) => i.symbol));
  return Promise.all(
    MARKET_INDICES.map(async (i) => {
      const q =
        (await batch).get(i.symbol) ??
        (i.symbol === 'BSE-BANK.BO'
          ? await indexClose(i.symbol)
          : await getStockSummary(i.symbol).catch(() => indexClose(i.symbol)));
      return q && !q.stale
        ? {
            ...i,
            value: q.current_price,
            change: q.day_change,
            change_pct: q.day_change_pct,
            source: q.feed_source,
            asOf: q.traded_at || q.quoted_at,
          }
        : { ...i, value: null };
    }),
  );
}
export async function GET() {
  if (!saved || Date.now() >= saved.until) saved = { until: Date.now() + 20000, data: read() };
  return Response.json(await saved.data);
}
