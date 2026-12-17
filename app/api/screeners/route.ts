import { NextResponse } from 'next/server';
import { marketBatch } from '@/lib/upstox-service';
import { getStockSummary } from '@/lib/yahoo-service';
import { rankings, universe } from '@/lib/radar';
import type { StockSummary } from '@/lib/types';
export const dynamic = 'force-dynamic';
let cache: { quotes: StockSummary[]; updated_at: number } | undefined;
async function scan() {
  const symbols = Array.from(
    new Set([
      ...universe.map((s) => s.symbol),
      'HAL.NS',
      'ETERNAL.NS',
      'IRFC.NS',
      'JIOFIN.NS',
      'BHEL.NS',
      'RVNL.NS',
      'BEL.NS',
      'SUZLON.NS',
      'PAYTM.NS',
      'BHARTIARTL.NS',
      'VEDL.NS',
      'ADANIPORTS.NS',
    ]),
  );
  const book = await marketBatch(symbols);
  const todo = symbols.filter((k) => !book.has(k));
  const end = Date.now() + 4500;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (todo.length && Date.now() < end) {
        const symbol = todo.shift()!;
        const s = await getStockSummary(symbol).catch(() => null);
        if (s && !s.stale) book.set(symbol, s);
      }
    }),
  );
  return { quotes: Array.from(book.values()), updated_at: Date.now() };
}
let pending: ReturnType<typeof scan> | undefined;
export async function GET() {
  if (!cache || Date.now() - cache.updated_at >= 30000) {
    pending ??= scan().finally(() => {
      pending = undefined;
    });
    cache = await pending;
  }
  return NextResponse.json({ ...cache, ...rankings(cache.quotes) });
}
