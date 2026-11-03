import { NextRequest, NextResponse } from 'next/server';
import { getStockSummary, getStockHistory } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || '1y';
  const interval = searchParams.get('interval') || '1d';

  try {
    const [summary, history] = await Promise.all([
      getStockSummary(params.ticker),
      getStockHistory(params.ticker, period, interval),
    ]);

    const indicators = calculateIndicators(params.ticker, period, interval, history.bars);

    return NextResponse.json({
      summary,
      history,
      indicators,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch bundle' }, { status: 400 });
  }
}
