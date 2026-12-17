import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/yahoo-service';

export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || '1y';
  const interval = searchParams.get('interval') || '1d';

  try {
    const history = await getStockHistory((await params).ticker, period, interval);
    return NextResponse.json(history);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch history' }, { status: 400 });
  }
}
