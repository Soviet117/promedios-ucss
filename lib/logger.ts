import { APP_VERSION } from './version';

type LogLevel = 'info' | 'warn' | 'error';

const SENSITIVE_KEY_PATTERN =
  /(password|pass|pwd|contrasena|cookie|viewstate|eventvalidation|token|secret)|^(cursos|notas|notasPrincipales|evaluacionesContinuas)$/i;

/**
 * Enmascara el código/usuario de intranet para evitar registrar identificadores completos.
 */
export function maskUsuario(usuario: string): string {
  const clean = usuario.trim();
  if (!clean) return '***';
  if (clean.length <= 4) return `${clean[0]}***`;
  return `${clean.slice(0, 2)}***${clean.slice(-2)}`;
}

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> {
  if (!meta) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (value === undefined) continue;
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = '[REDACTED]';
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

function emit(level: LogLevel, event: string, meta?: Record<string, unknown>): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    version: APP_VERSION,
    ...sanitizeMeta(meta),
  };
  const line = JSON.stringify(payload);

  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) => emit('info', event, meta),
  warn: (event: string, meta?: Record<string, unknown>) => emit('warn', event, meta),
  error: (event: string, meta?: Record<string, unknown>) => emit('error', event, meta),
};
