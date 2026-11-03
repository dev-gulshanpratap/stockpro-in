import { NextRequest, NextResponse } from 'next/server';
import { getStockSummary, getStockHistory } from '@/lib/yahoo-service';
import { calculateIndicators } from '@/lib/indicator-service';
import { fetchUpstoxQuote } from '@/lib/upstox-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || '1y';
  const interval = searchParams.get('interval') || '1d';

  try {
    const [summary, history, upstoxQuote] = await Promise.all([
      getStockSummary(params.ticker),
      getStockHistory(params.ticker, period, interval),
      fetchUpstoxQuote(params.ticker).catch(() => null),
    ]);

    let finalSummary = summary;
    if (upstoxQuote && summary) {
      const upstoxLtp = upstoxQuote.last_price || summary.current_price;
      const upstoxClose = upstoxQuote.ohlc?.close || summary.previous_close;
      const upstoxChange = upstoxQuote.net_change ?? (upstoxLtp - upstoxClose);
      const upstoxChangePct = upstoxClose > 0 ? (upstoxChange / upstoxClose) * 100 : summary.day_change_pct;

      finalSummary = {
        ...summary,
        current_price: round(upstoxLtp),
        previous_close: round(upstoxClose),
        day_change: round(upstoxChange),
        day_change_pct: round(upstoxChangePct),
        open_price: round(upstoxQuote.ohlc?.open || summary.open_price),
        day_high: round(upstoxQuote.ohlc?.high || summary.day_high),
        day_low: round(upstoxQuote.ohlc?.low || summary.day_low),
        volume: upstoxQuote.volume || summary.volume,
        feed_source: 'UPSTOX_LIVE',
      };
    }

    const indicators = calculateIndicators(params.ticker, period, interval, history.bars);

    return NextResponse.json({
      summary: finalSummary,
      history,
      indicators,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch bundle' }, { status: 400 });
  }
}

const round = (val: number) => Math.round(val * 100) / 100;
