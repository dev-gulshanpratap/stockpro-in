import { NextResponse } from 'next/server';
import { MARKET_INDICES } from '@/lib/stocks-db';
import { marketBatch } from '@/lib/upstox-service';
import { getStockSummary } from '@/lib/yahoo-service';
export const dynamic = 'force-dynamic';
export async function GET() {
  const live = await marketBatch(MARKET_INDICES.map((i) => i.symbol));
  const rows = await Promise.all(
    MARKET_INDICES.map(async (i) => {
      const q = live.get(i.symbol) ?? (await getStockSummary(i.symbol).catch(() => null));
      return q && !q.stale
        ? {
            ...i,
            value: q.current_price,
            change: q.day_change,
            change_pct: q.day_change_pct,
            source: q.feed_source,
          }
        : null;
    }),
  );
  return NextResponse.json(rows.filter(Boolean));
}
