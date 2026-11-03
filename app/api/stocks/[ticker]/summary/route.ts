import { NextRequest, NextResponse } from 'next/server';
import { getStockSummary } from '@/lib/yahoo-service';
import { fetchUpstoxQuote } from '@/lib/upstox-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  try {
    const [yahooSummary, upstoxQuote] = await Promise.all([
      getStockSummary(params.ticker).catch(() => null),
      fetchUpstoxQuote(params.ticker).catch(() => null),
    ]);

    if (!yahooSummary && !upstoxQuote) {
      return NextResponse.json({ error: 'Failed to fetch summary' }, { status: 404 });
    }

    if (upstoxQuote && yahooSummary) {
      const upstoxLtp = upstoxQuote.last_price || yahooSummary.current_price;
      const upstoxClose = upstoxQuote.ohlc?.close || yahooSummary.previous_close;
      const upstoxChange = upstoxQuote.net_change ?? (upstoxLtp - upstoxClose);
      const upstoxChangePct = upstoxClose > 0 ? (upstoxChange / upstoxClose) * 100 : yahooSummary.day_change_pct;

      return NextResponse.json({
        ...yahooSummary,
        current_price: round(upstoxLtp),
        previous_close: round(upstoxClose),
        day_change: round(upstoxChange),
        day_change_pct: round(upstoxChangePct),
        open_price: round(upstoxQuote.ohlc?.open || yahooSummary.open_price),
        day_high: round(upstoxQuote.ohlc?.high || yahooSummary.day_high),
        day_low: round(upstoxQuote.ohlc?.low || yahooSummary.day_low),
        volume: upstoxQuote.volume || yahooSummary.volume,
        feed_source: 'UPSTOX_LIVE',
      });
    }

    if (upstoxQuote) {
      const upstoxLtp = upstoxQuote.last_price;
      const upstoxClose = upstoxQuote.ohlc?.close || upstoxLtp;
      const upstoxChange = upstoxQuote.net_change ?? (upstoxLtp - upstoxClose);
      const upstoxChangePct = upstoxClose > 0 ? (upstoxChange / upstoxClose) * 100 : 0;

      return NextResponse.json({
        symbol: params.ticker,
        name: upstoxQuote.symbol || params.ticker,
        currency: 'INR',
        current_price: round(upstoxLtp),
        previous_close: round(upstoxClose),
        day_change: round(upstoxChange),
        day_change_pct: round(upstoxChangePct),
        market_cap: null,
        pe_ratio: null,
        week_52_high: round(upstoxQuote.upper_circuit_limit || upstoxLtp * 1.1),
        week_52_low: round(upstoxQuote.lower_circuit_limit || upstoxLtp * 0.9),
        volume: upstoxQuote.volume || 0,
        avg_volume: upstoxQuote.volume || 0,
        open_price: round(upstoxQuote.ohlc?.open || upstoxLtp),
        day_high: round(upstoxQuote.ohlc?.high || upstoxLtp),
        day_low: round(upstoxQuote.ohlc?.low || upstoxLtp),
        market_status: 'closed',
        feed_source: 'UPSTOX_LIVE',
      });
    }

    return NextResponse.json({
      ...yahooSummary,
      feed_source: 'YAHOO_FALLBACK',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch summary' }, { status: 404 });
  }
}

const round = (val: number) => Math.round(val * 100) / 100;
