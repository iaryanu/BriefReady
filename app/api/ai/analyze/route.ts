import { NextRequest, NextResponse } from 'next/server';
import { summarizeRequest } from '@/lib/gemini';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const originalRequest = typeof body?.originalRequest === 'string' ? body.originalRequest.trim() : '';
    if (originalRequest.length < 20) return NextResponse.json({ error: 'Paste at least 20 characters of the original client request.' }, { status: 400 });
    if (originalRequest.length > 18000) return NextResponse.json({ error: 'The request is too long. Keep it under 18,000 characters.' }, { status: 413 });

    const review = await summarizeRequest(originalRequest);
    return NextResponse.json(review, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gemini analysis failed.';
    const status = message.includes('not configured') ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
