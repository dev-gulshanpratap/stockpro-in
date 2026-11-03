import { NextRequest, NextResponse } from 'next/server';
import { getStockSummary } from '@/lib/yahoo-service';

export async function GET(
  req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  try {
    const summary = await getStockSummary(params.ticker);
    return NextResponse.json(summary);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch summary' }, { status: 404 });
  }
}
