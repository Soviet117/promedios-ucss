import { LoginApiResult } from '../types';

export const loginConBackendReal = async (
  usuario: string,
  password: string,
): Promise<LoginApiResult> => {
  try {
    const respuesta = await fetch('/api/login-ucss', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        usuario: usuario.trim(),
        password: password.trim(),
      }),
    });

    const datos = await respuesta.json();

    if (respuesta.ok && datos.success) {
      return {
        success: true,
        cursos: datos.cursos || [],
      };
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
    return {
      success: false,
      error: 'Error de conexión con el servidor. Verifica tu internet e intenta nuevamente.',
    };
  }
};
