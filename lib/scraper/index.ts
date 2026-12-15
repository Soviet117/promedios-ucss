import { CookieJar } from 'tough-cookie';
import type { Curso } from '@/app/types';
import { logger } from '@/lib/logger';
import { ScraperError } from './errors';
import {
  requestWithJar,
  resetIntranetPool,
  UCSS_BASE_PATH,
  UCSS_ORIGIN,
} from './http-client';
import {
  assertLoginSucceeded,
  extractAspNetLoginForm,
  parseCursosFromNotasHtml,
} from './parser';

export interface ScrapingResult {
  success: true;
  usuario: string;
  timestamp: string;
  cantidadCursos: number;
  cursos: Curso[];
  attemptsUsed: number;
  message: string;
  cleanupSession: () => Promise<void>;
}

const LOGIN_PATH = `${UCSS_BASE_PATH}/login/ingresar.aspx`;
const NOTAS_PATH = `${UCSS_BASE_PATH}/academico/notas.aspx`;
const LOGOUT_PATH = `${UCSS_BASE_PATH}/login/salir.aspx`;
const MAX_TRANSIENT_ATTEMPTS = 4;
const TRANSIENT_BACKOFF_MS = [250, 500, 900];

function isRetryableError(error: unknown): boolean {
  if (!(error instanceof ScraperError)) return true;
  return error.code === 'timeout' || error.code === 'conexion' || error.code === 'conexion_ssl';
}

/**
 * Extrae las notas del estudiante mediante flujo HTTP/2 puro sobre ASP.NET WebForms.
 * No almacena cookies ni credenciales; la sesión vive en RAM solo durante el request.
 */
export async function obtenerNotasDesdeUCSS(
  usuario: string,
  password: string,
): Promise<ScrapingResult> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_TRANSIENT_ATTEMPTS; attempt++) {
    const jar = new CookieJar();
    let handedOffCleanup = false;

    try {
      // 1. Obtener tokens ocultos ASP.NET (__VIEWSTATE, __EVENTVALIDATION, etc.)
      const loginPage = await requestWithJar(jar, LOGIN_PATH, {
        method: 'GET',
        timeoutMs: 10_000,
      });

      const formData = extractAspNetLoginForm(loginPage.bodyText);
      const postUrl = new URL(formData.action, `${UCSS_ORIGIN}${LOGIN_PATH}`);

      // 2. Enviar credenciales por POST application/x-www-form-urlencoded
      const formParams = new URLSearchParams({
        ...formData.fields,
        [formData.usernameFieldName]: usuario,
        [formData.passwordFieldName]: password,
        [formData.submitFieldName]: formData.submitFieldValue,
      });

      const postLogin = await requestWithJar(
        jar,
        `${postUrl.pathname}${postUrl.search}`,
        {
          method: 'POST',
          body: formParams.toString(),
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            origin: UCSS_ORIGIN,
            referer: `${UCSS_ORIGIN}${LOGIN_PATH}`,
          },
          timeoutMs: 12_000,
        },
      );

      // Si el POST ya terminó directamente en notas.aspx, ahorramos un round-trip
      let notasHtml = postLogin.bodyText;
      const alreadyInNotas = postLogin.url.toLowerCase().includes('/academico/notas.aspx');

      if (!alreadyInNotas) {
        assertLoginSucceeded(postLogin.bodyText);

        // 3. Solicitar el HTML de notas con las cookies de sesión autenticadas
        const notasRes = await requestWithJar(jar, NOTAS_PATH, {
          method: 'GET',
          headers: {
            referer: postLogin.url,
          },
          timeoutMs: 12_000,
        });
        notasHtml = notasRes.bodyText;
      }

      const cursos = parseCursosFromNotasHtml(notasHtml);

      handedOffCleanup = true;
      const cleanupSession = async () => {
        try {
          await requestWithJar(jar, LOGOUT_PATH, {
            method: 'GET',
            timeoutMs: 2_500,
            maxRedirects: 2,
          });
        } catch {
          // Cierre remoto best-effort
        } finally {
          await jar.removeAllCookies().catch(() => {});
        }
      };

      return {
        success: true,
        usuario,
        timestamp: new Date().toISOString(),
        cantidadCursos: cursos.length,
        cursos,
        attemptsUsed: attempt,
        message: `Se extrajeron ${cursos.length} cursos correctamente.`,
        cleanupSession,
      };
    } catch (error) {
      lastError = error;

      if (!handedOffCleanup) {
        await jar.removeAllCookies().catch(() => {});
      }

      if (!isRetryableError(error) || attempt === MAX_TRANSIENT_ATTEMPTS) {
        throw error;
      }

      logger.warn('scraper.retry', {
        attempt,
        maxAttempts: MAX_TRANSIENT_ATTEMPTS,
        code: error instanceof ScraperError ? error.code : 'desconocido',
        technicalDetail:
          error instanceof ScraperError
            ? error.technicalDetail || error.message
            : error instanceof Error
              ? error.message
              : 'Error desconocido',
      });

      resetIntranetPool();
      const delayMs = TRANSIENT_BACKOFF_MS[attempt - 1] ?? 900;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}
