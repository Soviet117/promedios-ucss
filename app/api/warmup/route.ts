import { NextResponse } from 'next/server';
import { warmUpIntranetConnection } from '@/lib/scraper/http-client';
import { APP_VERSION } from '@/lib/version';

export const dynamic = 'force-dynamic';

export async function GET() {
  const warmup = await warmUpIntranetConnection();

  return NextResponse.json(
    {
      ok: true,
      intranetReady: warmup.ok,
      latencyMs: warmup.latencyMs,
      version: APP_VERSION,
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  );
}
