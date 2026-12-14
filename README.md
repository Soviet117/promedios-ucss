Promedios UCSS
==============

Una herramienta web y PWA instalable desarrollada para los estudiantes de la
Universidad Catolica Sedes Sapientiae (UCSS) que automatiza el calculo del
promedio ponderado y las evaluaciones continuas, ahora con arquitectura HTTP/2
ultrarrapida (~1 s) en su version 2.0.0.

AVISO IMPORTANTE: Esta es una herramienta NO OFICIAL creada por un estudiante.
No esta afiliada, respaldada ni autorizada por la Universidad Catolica Sedes
Sapientiae (UCSS).


Novedades de la Version 2.2.0
-----------------------------

- Extraccion Ultrarrapida (HTTP/2 Keep-Alive): Se reemplazo Chromium/Puppeteer
  por comunicacion HTTP/2 directa sobre ASP.NET WebForms (undici + tough-cookie
  + cheerio) y precalentamiento automatico (/api/warmup), reduciendo el tiempo
  de consulta de ~25 s a ~1 s.
- Sin Sleep en Vercel (y compatible con Render): Al eliminar Chromium, el
  proyecto pesa menos de 2 MB en serverless y puede desplegarse nativamente en
  Vercel (donde no se duerme) o en Render usando RENDER=true.
- Descargable como App (PWA): Boton directo "Descargar App" para instalarla en
  Android, iPhone/iPad (Safari) y PC (Chrome/Edge/Brave) con carga instantanea
  del shell.
- Privacidad Estricta: Tus credenciales y notas NUNCA se almacenan en bases de
  datos, archivos ni cache del Service Worker (/api/* siempre NetworkOnly,
  CookieJar efimero en memoria por solicitud y cierre de sesion asincrono).
- 3 Modos de Calculo: Sin calcular, Por habilitadas y Por publicadas,
  conservando las formulas exactas:
  EC 20% + E1 10% + E2 20% + E3 20% + EF 30%.


Tecnologias Utilizadas
----------------------

- Frontend y Backend: Next.js 16.5 (App Router, React 19.3, TypeScript)
  https://nextjs.org/
- Estilizacion: Tailwind CSS v4
  https://tailwindcss.com/
- Motor HTTP/2 y Parsing:
  * Undici: https://undici.nodejs.org/
  * tough-cookie: https://github.com/salesforce/tough-cookie
  * Cheerio: https://cheerio.js.org/
- Testing: Vitest
  https://vitest.dev/
- PWA: Web App Manifest nativo + Service Worker auditable (public/sw.js)


Como Usarlo (Para Estudiantes)
------------------------------

1. Ingresa a la aplicacion desde tu navegador o instalala tocando
   "Descargar App".
2. Escribe tu usuario y contrasena de la intranet UCSS (los mismos de
   intranet.ucss.edu.pe).
3. Haz clic en "Obtener mis notas".
4. Cambia entre los modos de calculo segun necesites simular tus evaluaciones
   continuas.

Tu sesion es 100% efimera. El servidor consulta la intranet, entrega tus notas,
cierra la sesion remota en segundo plano y destruye el CookieJar en memoria.


Desarrollo Local y Despliegue
=============================

Instalacion y ejecucion local
-----------------------------

1. Clona el repositorio::

       git clone https://github.com/Soviet117/Promedios-UCSS.git
       cd Promedios-UCSS

2. Instala las dependencias::

       npm install

3. Ejecuta las pruebas unitarias y linting::

       npm test
       npm run lint

4. Inicia el servidor de desarrollo::

       npm run dev


Despliegue en Vercel (Recomendado -- Cero Sleep)
------------------------------------------------

El repositorio incluye vercel.json configurado para ejecutar las funciones cerca
de la ruta de red hacia Peru (iad1):

1. Importa el repositorio en Vercel (https://vercel.com/).
2. Deja el comando de build por defecto (npm run build) sin variables
   obligatorias.
3. Listo. La web carga desde CDN y las funciones no entran en hibernacion.


Despliegue en Render (Alternativo)
----------------------------------

El script render-build.sh activa RENDER=true para compilar en modo standalone.
Si quieres evitar que Render Free Tier entre en reposo en horario de clases,
puedes definir la variable de repositorio RENDER_WARMUP_URL en GitHub Actions
para activar el workflow .github/workflows/keep-warm.yml.


Contribuciones y Licencia
=========================

- Licencia: Software Libre (https://es.wikipedia.org/wiki/Software_libre)
- Repositorio: https://github.com/Soviet117/Promedios-UCSS
- Autor: Soviet117 (https://github.com/Soviet117)

Las sugerencias, reportes de errores (issues) y mejoras (pull requests) son
bienvenidas.
