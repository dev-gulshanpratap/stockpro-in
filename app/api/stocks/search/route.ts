import { NextRequest, NextResponse } from 'next/server';
import { searchStocks } from '@/lib/yahoo-service';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';
  if (!q || q.length > 100) {
    return NextResponse.json([]);
  }

  const results = await searchStocks(q);
  return NextResponse.json(results);
}
