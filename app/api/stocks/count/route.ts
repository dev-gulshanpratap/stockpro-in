import { NextResponse } from 'next/server';
import { INDIAN_STOCKS, SECTORS } from '@/lib/stocks-db';

export async function GET() {
  return NextResponse.json({
    total: INDIAN_STOCKS.length,
    sectors: SECTORS.length,
  });
}
