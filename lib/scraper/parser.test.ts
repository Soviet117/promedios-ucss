import { describe, expect, it } from 'vitest';
import {
  assertLoginSucceeded,
  extractAspNetLoginForm,
  parseCursosFromNotasHtml,
} from './parser';
import {
  IntranetStructureError,
  InvalidCredentialsError,
  NoCoursesFoundError,
} from './errors';

const LOGIN_HTML_FIXTURE = `
<html>
  <body>
    <form method="post" action="./ingresar.aspx" id="form1">
      <input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="MOCK_VIEWSTATE_123" />
      <input type="hidden" name="__VIEWSTATEGENERATOR" id="__VIEWSTATEGENERATOR" value="E0511DB9" />
      <input type="hidden" name="__EVENTVALIDATION" id="__EVENTVALIDATION" value="MOCK_EVENT_VAL_456" />
      <input type="hidden" name="hdnMsgTipo" id="hdnMsgTipo" value="" />
      <input type="hidden" name="hdnMsgTexto" id="hdnMsgTexto" value="" />
      <input name="txtUsuarioMail" type="text" id="txtUsuarioMail" />
      <input name="txtPwd" type="password" id="txtPwd" />
      <input type="submit" name="btnIngresar" value="Ingresar" id="btnIngresar" />
    </form>
  </body>
</html>
`;

const NOTAS_HTML_FIXTURE = `
<html>
  <body>
    <div class="css-curso-card">
      <div class="css-curso-card-body">
        <p>SEMESTRE: 2026-2</p>
        <p>INGENIERÍA DE SOFTWARE II</p>
        <div class="css-curso-card-body-cred-tipo">
          <p>CÓD.: IS-402</p>
          <p>CRÉD.: 4</p>
          <p>TIPO: Obligatorio</p>
        </div>
        <p>DOCENTE: PEREZ GOMEZ, JUAN</p>
      </div>
      <table class="css-curso-card-tabla-notas">
        <tr><th>EC</th><th>E1</th><th>E2</th><th>E3</th><th>EF</th><th>PF</th></tr>
        <tr>
          <td>15.00</td>
          <td>14</td>
          <td>16</td>
          <td>13</td>
          <td><font color="blue">17</font></td>
          <td><b>15.10</b></td>
        </tr>
      </table>
      <table class="css-curso-card-tabla-notas-ec">
        <tr>
          <th>EC1</th><th>EC2</th><th>EC3</th><th class="d-none">EC4</th>
        </tr>
        <tr>
          <td>16</td><td>14</td><td></td><td class="d-none"></td>
        </tr>
      </table>
    </div>
  </body>
</html>
`;

describe('lib/scraper/parser.ts', () => {
  it('extrae todos los campos ocultos ASP.NET y nombres de inputs desde ingresar.aspx', () => {
    const form = extractAspNetLoginForm(LOGIN_HTML_FIXTURE);
    expect(form.action).toBe('./ingresar.aspx');
    expect(form.usernameFieldName).toBe('txtUsuarioMail');
    expect(form.passwordFieldName).toBe('txtPwd');
    expect(form.submitFieldName).toBe('btnIngresar');
    expect(form.submitFieldValue).toBe('Ingresar');
    expect(form.fields.__VIEWSTATE).toBe('MOCK_VIEWSTATE_123');
    expect(form.fields.__VIEWSTATEGENERATOR).toBe('E0511DB9');
    expect(form.fields.__EVENTVALIDATION).toBe('MOCK_EVENT_VAL_456');
  });

  it('lanza IntranetStructureError si falta __VIEWSTATE en el login', () => {
    expect(() => extractAspNetLoginForm('<html><body><form></form></body></html>')).toThrow(
      IntranetStructureError,
    );
  });

  it('detecta credenciales inválidas por mensaje o permanencia en login', () => {
    expect(() =>
      assertLoginSucceeded('<html><body><p>Usuario o contraseña incorrectos</p></body></html>'),
    ).toThrow(InvalidCredentialsError);

    expect(() => assertLoginSucceeded(LOGIN_HTML_FIXTURE)).toThrow(InvalidCredentialsError);
  });

  it('permite continuar si la respuesta ya no corresponde al login', () => {
    expect(() => assertLoginSucceeded('<html><body><h1>Bienvenido</h1></body></html>')).not.toThrow();
  });

  it('parsea correctamente cursos, notas principales y evaluaciones continuas', () => {
    const cursos = parseCursosFromNotasHtml(NOTAS_HTML_FIXTURE);
    expect(cursos).toHaveLength(1);
    expect(cursos[0]).toMatchObject({
      id: 'curso_1',
      nombre: 'INGENIERÍA DE SOFTWARE II',
      codigo: 'IS-402',
      creditos: 4,
      tipo: 'Obligatorio',
      docente: 'PEREZ GOMEZ, JUAN',
      semestre: '2026-2',
      cantidadContinuas: 3,
      promedioFinal: '15.10',
      notasPrincipales: {
        EC: '15.00',
        E1: '14',
        E2: '16',
        E3: '13',
        EF: '17',
        PF: '15.10',
      },
      evaluacionesContinuas: {
        EC1: '16',
        EC2: '14',
        EC3: '',
      },
    });
  });

  it('no devuelve cursos falsos GEN-001 cuando no hay tarjetas', () => {
    expect(() =>
      parseCursosFromNotasHtml('<html><body><p>Mis notas del semestre</p></body></html>'),
    ).toThrow(NoCoursesFoundError);

    expect(() =>
      parseCursosFromNotasHtml('<html><body><div>Mantenimiento</div></body></html>'),
    ).toThrow(IntranetStructureError);
  });
});
