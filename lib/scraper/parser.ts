import * as cheerio from 'cheerio';
import type { Curso } from '@/app/types';
import {
  IntranetStructureError,
  InvalidCredentialsError,
  NoCoursesFoundError,
} from './errors';

export interface AspNetLoginFormData {
  action: string;
  fields: Record<string, string>;
  usernameFieldName: string;
  passwordFieldName: string;
  submitFieldName: string;
  submitFieldValue: string;
}

const CURSO_CARD_SELECTORS = [
  'div.css-curso-card',
  '.card',
  'div[class*="curso"]',
  'div[class*="materia"]',
];

const NOTAS_HEADERS = ['EC', 'E1', 'E2', 'E3', 'EF', 'PF'] as const;

const INVALID_LOGIN_PATTERNS = [
  'usuario o contraseña incorrectos',
  'contraseña incorrecta',
  'credenciales inválidas',
  'datos incorrectos',
];

/**
 * Extrae todos los campos ocultos ASP.NET WebForms (__VIEWSTATE, __EVENTVALIDATION, etc.)
 * y los nombres exactos de los controles de login desde ingresar.aspx.
 */
export function extractAspNetLoginForm(html: string): AspNetLoginFormData {
  const $ = cheerio.load(html);
  const form = $('form').first();

  if (!form.length) {
    throw new IntranetStructureError('No se encontró el formulario de login en ingresar.aspx.');
  }

  const fields: Record<string, string> = {};
  form.find('input[type="hidden"]').each((_, el) => {
    const name = $(el).attr('name');
    if (name) {
      fields[name] = $(el).attr('value') ?? '';
    }
  });

  if (!fields.__VIEWSTATE) {
    throw new IntranetStructureError('No se encontró __VIEWSTATE en el formulario de login.');
  }

  const usernameInput =
    form.find('input[name="txtUsuarioMail"]').first().length > 0
      ? form.find('input[name="txtUsuarioMail"]').first()
      : form.find('input[type="text"]').first();

  const passwordInput =
    form.find('input[name="txtPwd"]').first().length > 0
      ? form.find('input[name="txtPwd"]').first()
      : form.find('input[type="password"]').first();

  const submitInput =
    form.find('input[name="btnIngresar"]').first().length > 0
      ? form.find('input[name="btnIngresar"]').first()
      : form.find('input[type="submit"], button[type="submit"]').first();

  const usernameFieldName = usernameInput.attr('name') || 'txtUsuarioMail';
  const passwordFieldName = passwordInput.attr('name') || 'txtPwd';
  const submitFieldName = submitInput.attr('name') || 'btnIngresar';
  const submitFieldValue = submitInput.attr('value') || 'Ingresar';

  return {
    action: form.attr('action') || './ingresar.aspx',
    fields,
    usernameFieldName,
    passwordFieldName,
    submitFieldName,
    submitFieldValue,
  };
}

/**
 * Verifica si una respuesta HTML corresponde a un fallo de autenticación en la intranet.
 */
export function assertLoginSucceeded(html: string): void {
  const $ = cheerio.load(html);
  const bodyLower = $('body').text().toLowerCase();

  for (const pattern of INVALID_LOGIN_PATTERNS) {
    if (bodyLower.includes(pattern)) {
      throw new InvalidCredentialsError();
    }
  }

  const msgTipo = ($('input[name="hdnMsgTipo"]').attr('value') || '').toLowerCase();
  const msgTexto = ($('input[name="hdnMsgTexto"]').attr('value') || '').trim();
  if (msgTexto && (msgTipo.includes('error') || msgTipo.includes('danger') || msgTexto.toLowerCase().includes('incorrect'))) {
    throw new InvalidCredentialsError(msgTexto);
  }

  const stillOnLoginPage =
    $('input[name="txtUsuarioMail"]').length > 0 && $('input[name="txtPwd"]').length > 0;
  if (stillOnLoginPage) {
    throw new InvalidCredentialsError('Credenciales incorrectas o sesión no iniciada.');
  }
}

/**
 * Parsea el HTML de /academico/notas.aspx y devuelve la lista estructurada de cursos.
 */
export function parseCursosFromNotasHtml(html: string): Curso[] {
  const $ = cheerio.load(html);

  // Si la intranet redirigió de vuelta al login, la sesión no es válida
  if ($('input[name="txtUsuarioMail"]').length > 0 && $('input[name="txtPwd"]').length > 0) {
    throw new InvalidCredentialsError('No se pudo autenticar en la intranet UCSS.');
  }

  const cursosExtraidos: Curso[] = [];

  for (const selector of CURSO_CARD_SELECTORS) {
    const tarjetas = $(selector);
    if (tarjetas.length === 0) continue;

    tarjetas.each((_, element) => {
      const cursoEl = $(element);
      const nombre = extractCursoNombre($, cursoEl);
      if (!nombre) return;

      const { codigo, creditos, tipo } = extractCursoMeta($, cursoEl);
      const semestre = extractSemestre($, cursoEl);
      const docente = extractDocente($, cursoEl);
      const notasPrincipales = extractNotasPrincipales($, cursoEl);
      const { cantidadContinuas, evaluacionesContinuas } = extractEvaluacionesContinuas($, cursoEl);

      const index = cursosExtraidos.length + 1;
      cursosExtraidos.push({
        id: `curso_${index}`,
        nombre,
        codigo: codigo || `CURSO-${index}`,
        creditos,
        tipo: tipo || 'Regular',
        docente: docente || 'No asignado',
        ...(semestre ? { semestre } : {}),
        notasPrincipales:
          Object.keys(notasPrincipales).length > 0
            ? notasPrincipales
            : { EC: 'N/A', E1: 'N/A', E2: 'N/A', E3: 'N/A', EF: 'N/A', PF: '0' },
        cantidadContinuas,
        evaluacionesContinuas,
        promedioFinal: notasPrincipales.PF || '0',
      });
    });

    if (cursosExtraidos.length > 0) {
      break;
    }
  }

  if (cursosExtraidos.length === 0) {
    const pageText = $('body').text().toLowerCase();
    if (pageText.includes('no tiene cursos') || pageText.includes('sin matrícula') || pageText.includes('notas')) {
      throw new NoCoursesFoundError();
    }
    throw new IntranetStructureError();
  }

  return cursosExtraidos;
}

function extractSemestre(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): string {
  let semestre = '';
  cursoEl.find('.css-curso-card-body > p, p').each((_, elem) => {
    const texto = $(elem).text().trim();
    const match = texto.match(/semestre:\s*(.+)/i);
    if (match?.[1]) {
      semestre = match[1].trim();
      return false;
    }
  });
  return semestre;
}

function extractCursoNombre(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): string {
  let nombre = '';
  const parrafos = cursoEl.find('.css-curso-card-body > p');

  parrafos.each((_, elem) => {
    const texto = $(elem).text().trim();
    if (texto && !texto.toLowerCase().includes('semestre:')) {
      nombre = texto;
      return false;
    }
  });

  if (!nombre) {
    const fallbackSelectors = ['b', 'strong', 'h3', 'h4', '.nombre-curso', '.curso-nombre'];
    for (const sel of fallbackSelectors) {
      const texto = cursoEl.find(sel).first().text().trim();
      if (texto && !texto.toLowerCase().includes('semestre:')) {
        nombre = texto;
        break;
      }
    }
  }

  return nombre;
}

function extractCursoMeta(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): { codigo: string; creditos: number; tipo: string } {
  let codigo = '';
  let creditosText = '';
  let tipo = '';

  cursoEl.find('p, span, div').each((_, elem) => {
    const texto = $(elem).text();
    if (!codigo && (texto.includes('CÓD.:') || texto.includes('COD:'))) {
      codigo = texto.split(/CÓD\.?:/)[1]?.trim().split(/\s+/)[0] || '';
    }
    if (!creditosText && (texto.includes('CRÉD.:') || texto.includes('CRED:'))) {
      creditosText = texto.split(/CRÉD\.?:/)[1]?.trim().split(/\s+/)[0] || '';
    }
    if (!tipo && (texto.includes('TIPO:') || texto.includes('Tipo:'))) {
      tipo = texto.split(/TIPO:?/i)[1]?.trim().split(/\n/)[0]?.trim() || '';
    }
  });

  return {
    codigo,
    creditos: Number.parseInt(creditosText, 10) || 0,
    tipo,
  };
}

function extractDocente(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): string {
  let docente = '';
  for (const tag of ['p', 'span', 'div']) {
    cursoEl.find(tag).each((_, elem) => {
      const texto = $(elem).text();
      if (texto.includes('DOCENTE:') || texto.includes('Docente:')) {
        docente = texto.replace(/DOCENTE:?/i, '').trim();
        return false;
      }
    });
    if (docente) break;
  }
  return docente;
}

function extractNotasPrincipales(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): Record<string, string> {
  const notas: Record<string, string> = {};
  const tablaPrincipal = cursoEl.find('.css-curso-card-tabla-notas, table, .table').first();

  if (tablaPrincipal.length === 0) return notas;

  const dataRow = tablaPrincipal.find('tr').eq(1);
  if (dataRow.length === 0) return notas;

  dataRow.find('td, th').each((cellIndex, cell) => {
    const header = NOTAS_HEADERS[cellIndex];
    if (!header) return;

    const colorTag = $(cell).find('font, span, b, strong').first();
    const valor = (colorTag.length ? colorTag.text() : $(cell).text()).trim();
    notas[header] = valor;
  });

  return notas;
}

function extractEvaluacionesContinuas(
  $: cheerio.CheerioAPI,
  cursoEl: ReturnType<cheerio.CheerioAPI>,
): { cantidadContinuas: number; evaluacionesContinuas: Record<string, string> } {
  const evaluacionesContinuas: Record<string, string> = {};
  const tablas = cursoEl.find('table');
  const tablaEC =
    cursoEl.find('.css-curso-card-tabla-notas-ec').first().length > 0
      ? cursoEl.find('.css-curso-card-tabla-notas-ec').first()
      : tablas.eq(1);

  if (tablaEC.length === 0) {
    return { cantidadContinuas: 0, evaluacionesContinuas };
  }

  const headersEC = tablaEC.find('th');
  const cantidadContinuas = headersEC.filter((_, el) => !$(el).hasClass('d-none')).length;

  const dataRow = tablaEC.find('tr').eq(1);
  if (dataRow.length > 0) {
    dataRow.find('td').each((cellIndex, cell) => {
      const headerEC = headersEC.eq(cellIndex).text().trim();
      if (headerEC) {
        evaluacionesContinuas[headerEC] = $(cell).text().trim();
      }
    });
  }

  return { cantidadContinuas, evaluacionesContinuas };
}
