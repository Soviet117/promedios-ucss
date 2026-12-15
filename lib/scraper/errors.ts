export type ScraperErrorCode =
  | 'credenciales'
  | 'sin_cursos'
  | 'timeout'
  | 'estructura'
  | 'conexion_ssl'
  | 'conexion'
  | 'desconocido';

/**
 * Error base tipado para el motor de scraping UCSS.
 */
export class ScraperError extends Error {
  readonly code: ScraperErrorCode;
  readonly statusCode: number;
  readonly sugerencia: string;
  readonly technicalDetail?: string;

  constructor(
    message: string,
    code: ScraperErrorCode,
    statusCode = 500,
    sugerencia = 'Intenta nuevamente en unos segundos.',
    technicalDetail?: string,
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    this.sugerencia = sugerencia;
    this.technicalDetail = technicalDetail;
  }
}

export class InvalidCredentialsError extends ScraperError {
  constructor(message = 'Usuario o contraseña incorrectos.') {
    super(
      message,
      'credenciales',
      401,
      'Verifica tu usuario y contraseña de la intranet UCSS.',
    );
  }
}

export class NoCoursesFoundError extends ScraperError {
  constructor(message = 'No se encontraron cursos en tu cuenta.') {
    super(
      message,
      'sin_cursos',
      404,
      'Verifica que tengas cursos activos matriculados este semestre.',
    );
  }
}

export class IntranetTimeoutError extends ScraperError {
  constructor(message = 'La intranet UCSS no respondió a tiempo.') {
    super(
      message,
      'timeout',
      504,
      'La intranet puede estar saturada. Intenta nuevamente en unos segundos.',
    );
  }
}

export class IntranetStructureError extends ScraperError {
  constructor(message = 'No se pudo interpretar la página de notas de la intranet.') {
    super(
      message,
      'estructura',
      502,
      'La estructura de la intranet pudo haber cambiado o la sesión expiró.',
    );
  }
}

export class IntranetConnectionError extends ScraperError {
  constructor(
    message = 'Error al conectar con la intranet UCSS.',
    isSsl = false,
    technicalDetail?: string,
  ) {
    super(
      message,
      isSsl ? 'conexion_ssl' : 'conexion',
      502,
      'La intranet puede estar experimentando intermitencias. Intenta nuevamente.',
      technicalDetail,
    );
  }
}
