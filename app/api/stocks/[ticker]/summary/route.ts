import { indexClose } from '@/lib/index-close';
import { marketBatch } from '@/lib/upstox-service';
import { calendar } from '@/lib/calendar';
import { schedule } from '@/lib/sessions';
import { NextRequest, NextResponse } from 'next/server';
import { marketSummary } from '@/lib/upstox-service';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  try {
    const symbol = (await params).ticker;
    const holidays = calendar();
    const q =
      symbol === 'BSE-BANK.BO'
        ? ((await marketBatch([symbol])).get(symbol) ?? (await indexClose(symbol)))
        : await marketSummary(symbol).catch(() => indexClose(symbol));
    if (!q) throw Error();
    return NextResponse.json(
      { ...q, market_status: schedule(Date.now(), symbol, await holidays).status },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ error: 'Quote unavailable' }, { status: 503 });
  }
}
