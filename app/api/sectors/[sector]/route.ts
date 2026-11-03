import { NextRequest, NextResponse } from 'next/server';
import { INDIAN_STOCKS } from '@/lib/stocks-db';

export async function GET(
  req: NextRequest,
  { params }: { params: { sector: string } }
) {
  const sec = decodeURIComponent(params.sector).toLowerCase();
  const filtered = INDIAN_STOCKS.filter(s => s.sector.toLowerCase() === sec);
  return NextResponse.json(filtered);
}
