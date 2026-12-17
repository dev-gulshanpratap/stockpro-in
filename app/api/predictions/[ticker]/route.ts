import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory } from '@/lib/history';
import { calculateIndicators } from '@/lib/indicator-service';
import { generatePrediction, horizons } from '@/lib/quant-predictor';
export const dynamic = 'force-dynamic';
export async function POST(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  const horizon = Number(new URL(req.url).searchParams.get('horizon_minutes') ?? 120);
  if (!horizons.includes(horizon)) return NextResponse.json({ error: 'Invalid horizon' }, { status: 400 });
  try {
    const h = await getStockHistory((await params).ticker, '1mo', '5m');
    const indicators = calculateIndicators(h.symbol, h.period, h.interval, h.bars);
    return NextResponse.json({
      ...generatePrediction(h.symbol, h.bars, indicators.data, horizon),
      source: h.source,
    });
  } catch {
    return NextResponse.json({ error: 'Insufficient intraday market data' }, { status: 503 });
  }
}
export const GET = POST;
