import { NextRequest, NextResponse } from 'next/server';
import { getStockSentiment } from '@/lib/sentiment-engine';

export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  try {
    const sentiment = await getStockSentiment((await params).ticker);
    return NextResponse.json(sentiment);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Sentiment analysis failed' }, { status: 500 });
  }
}
