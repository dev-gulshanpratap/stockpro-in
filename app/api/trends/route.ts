import { MARKET_INDICES } from '@/lib/stocks-db';
import { getStockHistory } from '@/lib/history';
export const dynamic = 'force-dynamic';
let saved: { until: number; data: Promise<any> } | undefined;
async function load() {
  const result: Record<string, number[]> = {};
  const todo = [...MARKET_INDICES];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (todo.length) {
        const i = todo.shift()!;
        const history = await getStockHistory(i.symbol, '1mo', '1d').catch(() => null);
        result[i.symbol] = history?.bars.slice(-20).map((b) => b.close) || [];
      }
    }),
  );
  return result;
}
export async function GET() {
  if (!saved || saved.until <= Date.now()) saved = { until: Date.now() + 900000, data: load() };
  return Response.json(await saved.data, {
    headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=600' },
  });
}
