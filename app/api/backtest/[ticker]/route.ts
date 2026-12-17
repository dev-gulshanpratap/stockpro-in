import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';
import { runBacktestStrategy } from '@/lib/backtest-engine';

export async function POST(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  try {
    const cost = Number(new URL(req.url).searchParams.get('cost_bps') ?? 0);
    if (!Number.isFinite(cost) || cost < 0 || cost > 500)
      return NextResponse.json({ error: 'Invalid cost' }, { status: 400 });
    const history = await getStockHistory((await params).ticker, '1y', '1d');
    const indicators = calculateIndicators((await params).ticker, '1y', '1d', history.bars);
    const result = runBacktestStrategy((await params).ticker, history.bars, indicators.data, 100000, cost);

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Backtest failed' }, { status: 500 });
  }
}
