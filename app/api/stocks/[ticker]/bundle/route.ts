import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/history';
import { calculateIndicators } from '@/lib/indicator-service';
import { marketSummary } from '@/lib/upstox-service';

export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || '1y';
  const interval = searchParams.get('interval') || '1d';

  try {
    const [summary, history] = await Promise.all([
      searchParams.get('only') === 'chart' ? null : marketSummary((await params).ticker).catch(() => null),
      getStockHistory((await params).ticker, period, interval),
    ]);
    const indicators = calculateIndicators(history.symbol, period, interval, history.bars);
    return NextResponse.json({ summary, history, indicators });
  } catch {
    return NextResponse.json({ error: 'Market data unavailable' }, { status: 503 });
  }
}
