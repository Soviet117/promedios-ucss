import { Pool } from 'undici';
import type { CookieJar } from 'tough-cookie';
import { IntranetConnectionError, IntranetTimeoutError } from './errors';

export const UCSS_ORIGIN = 'https://intranet.ucss.edu.pe';
export const UCSS_BASE_PATH = '/ucss-intranet';

const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

// Pool global reutilizable: mantiene conexiones TLS + HTTP/1.1 Keep-Alive calientes entre requests
// sin compartir cookies (cada usuario usa su propio CookieJar efímero en RAM).
// Nota: evitar allowH2: true y overrides en connect porque el balanceador IIS de UCSS
// rechaza algunos handshakes iniciales ALPN/H2 con ERR_SSL_WRONG_VERSION_NUMBER.
const globalForPool = globalThis as unknown as {
  __ucssPool?: Pool;
};

function getIntranetPool(): Pool {
  if (!globalForPool.__ucssPool) {
    globalForPool.__ucssPool = new Pool(UCSS_ORIGIN, {
      connections: 4,
      pipelining: 1,
      keepAliveTimeout: 4_000,
      keepAliveMaxTimeout: 10_000,
      headersTimeout: 12_000,
      bodyTimeout: 12_000,
    });
  }
  return globalForPool.__ucssPool;
}

/**
 * Destruye el pool TLS/Keep-Alive actual para descartar sockets obsoletos o dañados
 * tras errores TLS o congelamiento de funciones serverless.
 */
export function resetIntranetPool(): void {
  const pool = globalForPool.__ucssPool;
  globalForPool.__ucssPool = undefined;
  if (pool) {
    pool.destroy().catch(() => {});
  }
}

export interface HttpResponse {
  statusCode: number;
  url: string;
  bodyText: string;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'HEAD';
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxRedirects?: number;
}

function storeCookies(jar: CookieJar, setCookieHeader: string | string[] | undefined, url: string): void {
  if (!setCookieHeader) return;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const cookie of cookies) {
    try {
      jar.setCookieSync(cookie, url);
    } catch {
      // Ignorar cookies malformadas del servidor sin romper la sesión
    }
  }
}

function extractErrorDetails(error: unknown): string {
  if (!(error instanceof Error)) return 'Error de red desconocido';
  const parts = [error.message];
  const withCode = error as Error & { code?: unknown; cause?: unknown };
  if (typeof withCode.code === 'string' && withCode.code) {
    parts.push(withCode.code);
  }
  if (withCode.cause instanceof Error && withCode.cause.message) {
    parts.push(withCode.cause.message);
  }
  return parts.filter(Boolean).join(' | ');
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = extractErrorDetails(error).toLowerCase();
  return (
    error.name === 'AbortError' ||
    error.name === 'TimeoutError' ||
    error.name === 'HeadersTimeoutError' ||
    error.name === 'BodyTimeoutError' ||
    error.name === 'ConnectTimeoutError' ||
    msg.includes('timeout') ||
    msg.includes('timed out')
  );
}

function isSslError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = extractErrorDetails(error).toLowerCase();
  return (
    msg.includes('ssl') ||
    msg.includes('certificate') ||
    msg.includes('tls') ||
    msg.includes('wrong version number') ||
    msg.includes('tls_validate_record_header') ||
    msg.includes('err_ssl')
  );
}

function isTransientSocketError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (isSslError(error)) return true;
  const msg = extractErrorDetails(error).toLowerCase();
  return (
    msg.includes('und_err_socket') ||
    msg.includes('econnreset') ||
    msg.includes('epipe') ||
    msg.includes('socket hang up') ||
    msg.includes('other side closed')
  );
}

function toTransportError(error: unknown): IntranetTimeoutError | IntranetConnectionError {
  if (isTimeoutError(error)) {
    return new IntranetTimeoutError();
  }
  const technicalDetail = extractErrorDetails(error);
  const ssl = isSslError(error);
  const userMessage = ssl
    ? 'No se pudo establecer conexión segura con la intranet UCSS.'
    : 'Error al conectar con la intranet UCSS.';
  return new IntranetConnectionError(userMessage, ssl, technicalDetail);
}

const REQUEST_RETRY_DELAY_MS = 150;

async function sendPoolRequest(
  path: string,
  method: 'GET' | 'POST' | 'HEAD',
  headers: Record<string, string>,
  body: string | undefined,
  timeoutMs: number,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const pool = getIntranetPool();
    try {
      return await pool.request({
        path,
        method,
        headers,
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (isTimeoutError(error)) {
        throw new IntranetTimeoutError();
      }
      if (attempt === 0 && isTransientSocketError(error)) {
        resetIntranetPool();
        await new Promise((resolve) => setTimeout(resolve, REQUEST_RETRY_DELAY_MS));
        continue;
      }
      throw toTransportError(error);
    }
  }

  throw new IntranetConnectionError('Error al conectar con la intranet UCSS.');
}

/**
 * Ejecuta una petición HTTP/1.1 Keep-Alive usando el Pool persistente y el CookieJar efímero
 * del usuario, resolviendo redirecciones 301/302/303 de ASP.NET WebForms dentro del mismo origen UCSS.
 */
export async function requestWithJar(
  jar: CookieJar,
  initialPath: string,
  options: RequestOptions = {},
): Promise<HttpResponse> {
  const maxRedirects = options.maxRedirects ?? 5;
  const timeoutMs = options.timeoutMs ?? 12_000;

  let currentUrl = new URL(initialPath, UCSS_ORIGIN);
  let method: 'GET' | 'POST' | 'HEAD' = options.method ?? 'GET';
  let body = options.body;
  let extraHeaders = options.headers ?? {};

  for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount++) {
    const cookieHeader = jar.getCookieStringSync(currentUrl.toString());
    const requestHeaders: Record<string, string> = {
      'user-agent': DEFAULT_USER_AGENT,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'accept-language': 'es-PE,es;q=0.9,en;q=0.8',
      ...extraHeaders,
    };

    if (cookieHeader) {
      requestHeaders.cookie = cookieHeader;
    }

    const response = await sendPoolRequest(
      `${currentUrl.pathname}${currentUrl.search}`,
      method,
      requestHeaders,
      body,
      timeoutMs,
    );

    storeCookies(jar, response.headers['set-cookie'], currentUrl.toString());

    const statusCode = response.statusCode;
    const locationHeader = response.headers.location;
    const location = Array.isArray(locationHeader) ? locationHeader[0] : locationHeader;

    const isRedirect =
      statusCode >= 300 && statusCode < 400 && Boolean(location);

    if (isRedirect && location) {
      // Drenar el cuerpo para liberar el stream HTTP/2 de vuelta al pool
      await response.body.dump().catch(() => {});

      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.origin !== UCSS_ORIGIN) {
        throw new IntranetConnectionError(`Redirección inesperada fuera de la intranet: ${nextUrl.origin}`);
      }

      if (statusCode === 301 || statusCode === 302 || statusCode === 303) {
        method = 'GET';
        body = undefined;
        extraHeaders = {
          referer: currentUrl.toString(),
        };
      }

      currentUrl = nextUrl;
      continue;
    }

    let bodyText = '';
    if (method !== 'HEAD') {
      try {
        bodyText = await response.body.text();
      } catch (error) {
        if (isTransientSocketError(error)) {
          resetIntranetPool();
        }
        throw toTransportError(error);
      }
    }
    return {
      statusCode,
      url: currentUrl.toString(),
      bodyText,
    };
  }

  throw new IntranetConnectionError('Demasiadas redirecciones desde la intranet UCSS.');
}

/**
 * Precalienta el socket TLS Keep-Alive hacia la intranet UCSS sin enviar credenciales.
 */
export async function warmUpIntranetConnection(): Promise<{ ok: boolean; latencyMs: number }> {
  const startedAt = Date.now();

  for (let attempt = 0; attempt < 2; attempt++) {
    const pool = getIntranetPool();
    try {
      const response = await pool.request({
        path: `${UCSS_BASE_PATH}/login/ingresar.aspx`,
        method: 'GET',
        headers: {
          'user-agent': DEFAULT_USER_AGENT,
        },
        signal: AbortSignal.timeout(4_500),
      });
      await response.body.dump().catch(() => {});
      return { ok: response.statusCode < 500, latencyMs: Date.now() - startedAt };
    } catch (error) {
      if (isTransientSocketError(error)) {
        resetIntranetPool();
      }
      if (attempt === 1) {
        return { ok: false, latencyMs: Date.now() - startedAt };
      }
    }
  }

  return { ok: false, latencyMs: Date.now() - startedAt };
}
