import { NextRequest, NextResponse } from 'next/server';
import { getStockHistory, getStockSummary } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';
import { generatePrediction } from '@/lib/quant-predictor';
import { getStockSentiment } from '@/lib/sentiment-engine';

async function handlePrediction(req: NextRequest, ticker: string) {
  const { searchParams } = new URL(req.url);
  const horizonMinutes = parseInt(searchParams.get('horizon_minutes') || '120', 10);

  try {
    const [summary, history, sentiment, niftySummary, vixSummary] = await Promise.all([
      getStockSummary(ticker),
      getStockHistory(ticker, '1y', '1d'),
      getStockSentiment(ticker).catch(() => ({ overall_score: 0 })),
      getStockSummary('^NSEI').catch(() => null),
      getStockSummary('^INDIAVIX').catch(() => null),
    ]);

    const indicators = calculateIndicators(ticker, '1y', '1d', history.bars);

    // Confluence Inputs: NIFTY 50 + India VIX + Derivatives PCR
    const niftyChangePct = niftySummary?.day_change_pct ?? 0;
    const niftyPrice = niftySummary?.current_price ?? 23500;
    const niftySentiment = niftyChangePct > 0.2 ? 'BULLISH' : niftyChangePct < -0.2 ? 'BEARISH' : 'NEUTRAL';
    const indiaVix = vixSummary?.current_price ?? 15.2;

    // F&O Options PCR calculation
    const stockChg = summary.day_change_pct || 0;
    const estimatedPcr = Math.max(0.65, Math.min(1.65, Math.round((1.05 + (stockChg * 0.07)) * 100) / 100));
    const strikeInterval = summary.current_price > 5000 ? 100 : summary.current_price > 1000 ? 50 : 20;
    const maxPain = Math.round(summary.current_price / strikeInterval) * strikeInterval;

    const prediction = generatePrediction(
      ticker,
      summary.current_price,
      history.bars,
      indicators.data,
      horizonMinutes,
      sentiment.overall_score,
      {
        niftyPrice,
        niftyChangePct,
        niftySentiment,
        indiaVix,
      },
      {
        pcr: estimatedPcr,
        maxPain,
        sentiment: estimatedPcr > 1.15 ? 'BULLISH' : estimatedPcr < 0.8 ? 'BEARISH' : 'NEUTRAL',
      }
    );

    return NextResponse.json(prediction);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Prediction failed' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  return handlePrediction(req, params.ticker);
}

export async function GET(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  return handlePrediction(req, params.ticker);
}
