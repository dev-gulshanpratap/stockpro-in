import { marketBatch } from '@/lib/upstox-service';
import { getStockSummary } from '@/lib/yahoo-service';
import { INDIAN_STOCKS } from '@/lib/stocks-db';
const directory = new Set(INDIAN_STOCKS.map((x) => x.symbol));
export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get('symbols') || '').split(',');
  if (raw.length > 40 || raw.some((k) => !/^([A-Z0-9&_.-]{1,45}\.(NS|BO)|\^[A-Z0-9]{1,20})$/.test(k)))
    return Response.json([], { status: 400 });
  const sym = Array.from(new Set(raw)),
    book = await marketBatch(sym);
  await Promise.all(
    sym
      .filter((s) => !book.has(s) && directory.has(s))
      .slice(0, 8)
      .map(async (s) => {
        const q = await getStockSummary(s).catch(() => null);
        if (q && !q.stale) book.set(s, q);
      }),
  );
  return Response.json(Array.from(book.values()), { headers: { 'Cache-Control': 'private, no-store' } });
}
