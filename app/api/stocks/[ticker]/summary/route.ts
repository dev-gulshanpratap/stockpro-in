import { NextRequest, NextResponse } from 'next/server';
import { marketSummary } from '@/lib/upstox-service';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  try {
    return NextResponse.json(await marketSummary((await params).ticker));
  } catch {
    return NextResponse.json({ error: 'Quote unavailable' }, { status: 503 });
  }
}
