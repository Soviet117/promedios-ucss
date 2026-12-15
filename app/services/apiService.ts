import { LoginApiResult } from '../types';

const RETRYABLE_ERROR_CODES = new Set(['conexion_ssl', 'conexion', 'timeout']);
const CLIENT_MAX_ATTEMPTS = 2;
const CLIENT_RETRY_DELAY_MS = 400;

export const loginConBackendReal = async (
  usuario: string,
  password: string,
): Promise<LoginApiResult> => {
  const payload = JSON.stringify({
    usuario: usuario.trim(),
    password: password.trim(),
  });

  for (let attempt = 1; attempt <= CLIENT_MAX_ATTEMPTS; attempt++) {
    try {
      const respuesta = await fetch('/api/login-ucss', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      });

      const datos = await respuesta.json();

      if (respuesta.ok && datos.success) {
        return {
          success: true,
          cursos: datos.cursos || [],
        };
      }

      const esTransitorio =
        respuesta.status === 502 ||
        respuesta.status === 504 ||
        RETRYABLE_ERROR_CODES.has(datos.tipoError);

      if (esTransitorio && attempt < CLIENT_MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, CLIENT_RETRY_DELAY_MS));
        continue;
      }

      const mensaje = datos.sugerencia
        ? `${datos.error} ${datos.sugerencia}`
        : datos.error || 'Credenciales incorrectas o problema de conexión.';

      return {
        success: false,
        error: mensaje,
        sugerencia: datos.sugerencia,
      };
    } catch {
      if (attempt < CLIENT_MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, CLIENT_RETRY_DELAY_MS));
        continue;
      }

      return {
        success: false,
        error: 'Error de conexión con el servidor. Verifica tu internet e intenta nuevamente.',
      };
    }
  }

  return {
    success: false,
    error: 'Error de conexión con el servidor. Verifica tu internet e intenta nuevamente.',
  };
};
