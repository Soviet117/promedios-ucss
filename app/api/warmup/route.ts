import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { warmUpIntranetConnection } from '@/lib/scraper/http-client';
import { APP_VERSION } from '@/lib/version';

export const dynamic = 'force-dynamic';

export async function GET() {
  const warmup = await warmUpIntranetConnection();

  if (warmup.ok) {
    logger.info('warmup.ready', { latencyMs: warmup.latencyMs });
  } else {
    logger.warn('warmup.degraded', { latencyMs: warmup.latencyMs });
  }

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
