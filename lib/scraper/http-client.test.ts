import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IntranetConnectionError } from './errors';

const SSL_RAW_ERROR =
  '801E2AD5927F0000:error:0A00010B:SSL routines:tls_validate_record_header:wrong version number:ssl/record/methods/tlsany_meth.c:78:';

const LOGIN_HTML = `
<html>
  <body>
    <form method="post" action="./ingresar.aspx" id="form1">
      <input type="hidden" name="__VIEWSTATE" value="VS_OK" />
      <input type="hidden" name="__EVENTVALIDATION" value="EV_OK" />
      <input name="txtUsuarioMail" type="text" />
      <input name="txtPwd" type="password" />
      <input type="submit" name="btnIngresar" value="Ingresar" />
    </form>
  </body>
</html>
`;

const NOTAS_HTML = `
<html>
  <body>
    <div class="css-curso-card">
      <div class="css-curso-card-body">
        <p>SEMESTRE: 2026-2</p>
        <p>ALGORITMOS Y ESTRUCTURAS</p>
        <p>CÓD.: AE-201</p>
        <p>CRÉD.: 4</p>
        <p>TIPO: Obligatorio</p>
        <p>DOCENTE: DOCENTE PRUEBA</p>
      </div>
      <table class="css-curso-card-tabla-notas">
        <tr><th>EC</th><th>E1</th><th>E2</th><th>E3</th><th>EF</th><th>PF</th></tr>
        <tr><td>15</td><td>14</td><td>16</td><td></td><td></td><td></td></tr>
      </table>
      <table class="css-curso-card-tabla-notas-ec">
        <tr><th>EC1</th><th>EC2</th></tr>
        <tr><td>15</td><td>15</td></tr>
      </table>
    </div>
  </body>
</html>
`;

const mockPoolRequest = vi.fn();
const mockPoolDestroy = vi.fn().mockResolvedValue(undefined);
let createdPoolsCount = 0;

vi.mock('undici', () => ({
  Pool: class MockPool {
    constructor() {
      createdPoolsCount++;
    }
    request = mockPoolRequest;
    destroy = mockPoolDestroy;
  },
}));

describe('resiliencia TLS/SSL en http-client y scraper', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    createdPoolsCount = 0;
    const { resetIntranetPool } = await import('./http-client');
    resetIntranetPool();
    mockPoolDestroy.mockClear();
  });

  it('recicla el Pool y se recupera automáticamente ante wrong version number en los primeros intentos', async () => {
    mockPoolRequest
      .mockRejectedValueOnce(new Error(SSL_RAW_ERROR))
      .mockRejectedValueOnce(new Error(SSL_RAW_ERROR))
      .mockResolvedValueOnce({
        statusCode: 200,
        headers: { 'set-cookie': 'ASP.NET_SessionId=abc123; path=/' },
        body: { text: async () => LOGIN_HTML, dump: async () => {} },
      })
      .mockResolvedValueOnce({
        statusCode: 302,
        headers: { location: '/ucss-intranet/academico/notas.aspx' },
        body: { text: async () => '', dump: async () => {} },
      })
      .mockResolvedValueOnce({
        statusCode: 200,
        headers: {},
        body: { text: async () => NOTAS_HTML, dump: async () => {} },
      });

    const { obtenerNotasDesdeUCSS } = await import('./index');
    const resultado = await obtenerNotasDesdeUCSS('2023100001', 'secreto');

    expect(resultado.success).toBe(true);
    expect(resultado.cursos).toHaveLength(1);
    expect(resultado.cursos[0].nombre).toBe('ALGORITMOS Y ESTRUCTURAS');
    expect(mockPoolDestroy).toHaveBeenCalled();
    expect(createdPoolsCount).toBeGreaterThanOrEqual(2);
  });

  it('sanitiza el mensaje al usuario si el fallo SSL persiste, conservando technicalDetail para logs', async () => {
    mockPoolRequest.mockRejectedValue(new Error(SSL_RAW_ERROR));

    const { obtenerNotasDesdeUCSS } = await import('./index');

    let captured: unknown;
    try {
      await obtenerNotasDesdeUCSS('2023100001', 'secreto');
    } catch (err) {
      captured = err;
    }

    expect(captured).toBeInstanceOf(IntranetConnectionError);
    const err = captured as IntranetConnectionError;
    expect(err.code).toBe('conexion_ssl');
    expect(err.message).not.toContain('0A00010B');
    expect(err.message).not.toContain('tlsany_meth.c');
    expect(err.message).not.toContain('wrong version number');
    expect(err.technicalDetail).toContain('wrong version number');
  });
});
