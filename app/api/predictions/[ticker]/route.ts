import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory, getStockSummary } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';
import { generatePrediction } from '@/lib/quant-predictor';
import { getStockSentiment } from '@/lib/sentiment-engine';

export async function POST(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  const { searchParams } = new URL(req.url);
  const horizonMinutes = parseInt(searchParams.get('horizon_minutes') || '120', 10);

  try {
    const [summary, history, sentiment] = await Promise.all([
      getStockSummary(params.ticker),
      getStockHistory(params.ticker, '1y', '1d'),
      getStockSentiment(params.ticker).catch(() => ({ overall_score: 0 })),
    ]);

    const indicators = calculateIndicators(params.ticker, '1y', '1d', history.bars);
    const prediction = generatePrediction(
      params.ticker,
      summary.current_price,
      history.bars,
      indicators.data,
      horizonMinutes,
      sentiment.overall_score
    );

    return NextResponse.json(prediction);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Prediction failed' }, { status: 500 });
  }
}
