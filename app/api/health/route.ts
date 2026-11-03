import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'StockProphet India (Vercel Global Edge Serverless)',
    timestamp: new Date().toISOString(),
  });
}
