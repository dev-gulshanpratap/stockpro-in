import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';
import { runBacktestStrategy } from '@/lib/backtest-engine';

export async function POST(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  try {
    const history = await getStockHistory(params.ticker, '2y', '1d');
    const indicators = calculateIndicators(params.ticker, '2y', '1d', history.bars);
    const result = runBacktestStrategy(params.ticker, history.bars, indicators.data);

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Backtest failed' }, { status: 500 });
  }
}
