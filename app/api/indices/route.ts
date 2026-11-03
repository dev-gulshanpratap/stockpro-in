import { NextResponse } from 'next/server';
import { getMarketIndices } from '@/lib/yahoo-service';

export async function GET() {
  try {
    const indices = await getMarketIndices();
    return NextResponse.json(indices);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch indices' }, { status: 500 });
  }
}
