import { NextResponse } from 'next/server';
import { getMarketIndices } from '@/lib/yahoo-service';
import { getUpstoxIndices } from '@/lib/upstox-service';

export async function GET() {
  try {
    const [yahooIndices, upstoxIndices] = await Promise.all([
      getMarketIndices().catch(() => []),
      getUpstoxIndices().catch(() => null),
    ]);

    if (!upstoxIndices || upstoxIndices.length === 0) {
      return NextResponse.json(yahooIndices);
    }

    // Merge Upstox real-time prices into the indices list
    const upstoxMap = new Map(upstoxIndices.map(item => [item.symbol, item]));

    const merged = yahooIndices.map((idx: any) => {
      const live = upstoxMap.get(idx.symbol);
      if (live) {
        return {
          ...idx,
          current_price: live.current_price,
          previous_close: live.previous_close,
          change: live.change,
          change_pct: live.change_pct,
          source: 'UPSTOX_LIVE',
        };
      }
      return idx;
    });

    return NextResponse.json(merged);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch indices' }, { status: 500 });
  }
}
