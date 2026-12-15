import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger, maskUsuario } from './logger';

describe('lib/logger.ts — logs estructurados seguros para Vercel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('enmascara el usuario sin exponer el código completo', () => {
    expect(maskUsuario('2023100089')).toBe('20***89');
    expect(maskUsuario('abc')).toBe('a***');
    expect(maskUsuario('')).toBe('***');
  });

  it('emite JSON estructurado en NODE_ENV=production para info, warn y error', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    logger.info('login.success', { durationMs: 420, cantidadCursos: 6 });
    logger.warn('scraper.retry', { attempt: 1, code: 'conexion_ssl' });
    logger.error('login.failed', { statusCode: 502, technicalDetail: 'wrong version number' });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);

    const parsedInfo = JSON.parse(infoSpy.mock.calls[0][0] as string);
    expect(parsedInfo).toMatchObject({
      level: 'info',
      event: 'login.success',
      durationMs: 420,
      cantidadCursos: 6,
    });
  });

  it('redacta campos sensibles si se pasan accidentalmente en metadatos', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    logger.warn('login.rejected', {
      usuario: maskUsuario('2023100089'),
      password: 'miPasswordSecreta',
      cookie: 'ASP.NET_SessionId=xyz',
      notas: [{ curso: 'Mat' }],
    });

    const line = warnSpy.mock.calls[0][0] as string;
    expect(line).not.toContain('miPasswordSecreta');
    expect(line).not.toContain('ASP.NET_SessionId=xyz');
    expect(line).toContain('[REDACTED]');
  });
});
