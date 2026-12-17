import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/history';
import { calculateIndicators } from '@/lib/indicator-service';

export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || '1y';
  const interval = searchParams.get('interval') || '1d';

  try {
    const history = await getStockHistory((await params).ticker, period, interval);
    const indicators = calculateIndicators((await params).ticker, period, interval, history.bars);
    return NextResponse.json({ ...indicators, source: history.source });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to calculate indicators' }, { status: 400 });
  }
}
