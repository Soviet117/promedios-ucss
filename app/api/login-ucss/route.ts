import { after, NextRequest, NextResponse } from 'next/server';
import { logger, maskUsuario } from '@/lib/logger';
import { obtenerNotasDesdeUCSS } from '@/lib/scraper';
import { ScraperError } from '@/lib/scraper/errors';
import { APP_VERSION } from '@/lib/version';

interface LoginRequestBody {
  usuario?: unknown;
  password?: unknown;
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();
  let usuarioMasked = '***';

  try {
    const body = (await request.json().catch(() => ({}))) as LoginRequestBody;
    const usuario = typeof body.usuario === 'string' ? body.usuario.trim() : '';
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    usuarioMasked = maskUsuario(usuario);

    if (!usuario || !password) {
      logger.warn('login.invalid_payload', {
        requestId,
        usuario: usuarioMasked,
        durationMs: Date.now() - startedAt,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'Por favor, ingresa usuario y contraseña.',
          sugerencia: 'Ambos campos son requeridos.',
        },
        { status: 400 },
      );
    }

    const { cleanupSession, ...resultado } = await obtenerNotasDesdeUCSS(usuario, password);

    // Cierra la sesión en intranet y limpia el CookieJar sin añadir latencia al usuario
    after(async () => {
      await cleanupSession();
    });

    const creditosTotales = resultado.cursos.reduce(
      (sum, curso) => sum + (curso.creditos || 0),
      0,
    );

    logger.info('login.success', {
      requestId,
      usuario: usuarioMasked,
      cantidadCursos: resultado.cantidadCursos,
      attemptsUsed: resultado.attemptsUsed,
      durationMs: Date.now() - startedAt,
    });

    return NextResponse.json({
      ...resultado,
      metadata: {
        fechaExtraccion: new Date().toISOString(),
        creditosTotales,
        version: APP_VERSION,
      },
    });
  } catch (error: unknown) {
    const durationMs = Date.now() - startedAt;

    if (error instanceof ScraperError) {
      const logMeta = {
        requestId,
        usuario: usuarioMasked,
        tipoError: error.code,
        statusCode: error.statusCode,
        technicalDetail: error.technicalDetail || error.message,
        durationMs,
      };

      if (error.statusCode >= 500) {
        logger.error('login.failed', logMeta);
      } else {
        logger.warn('login.rejected', logMeta);
      }

      return NextResponse.json(
        {
          success: false,
          error: error.message,
          sugerencia: error.sugerencia,
          tipoError: error.code,
          timestamp: new Date().toISOString(),
        },
        { status: error.statusCode },
      );
    }

    const message = error instanceof Error ? error.message : 'Error desconocido';
    logger.error('login.unexpected_error', {
      requestId,
      usuario: usuarioMasked,
      message,
      durationMs,
    });

    return NextResponse.json(
      {
        success: false,
        error: 'No se pudieron obtener las notas.',
        sugerencia: 'Intenta nuevamente en unos segundos.',
        tipoError: 'desconocido',
        detalles: process.env.NODE_ENV === 'development' ? message : undefined,
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function GET() {
  return NextResponse.json({
    status: 'operativo',
    version: APP_VERSION,
    engine: 'http2-webforms',
    descripcion: 'API de consulta de notas UCSS',
    fecha: new Date().toISOString(),
    endpoints: {
      login: 'POST /api/login-ucss',
      warmup: 'GET /api/warmup',
      estado: 'GET /api/login-ucss',
    },
  });
}
