import { NextResponse } from 'next/server';
import { SECTORS } from '@/lib/stocks-db';

export async function GET() {
  return NextResponse.json(SECTORS);
}
