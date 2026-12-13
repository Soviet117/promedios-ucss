# Calculadora de Promedios UCSS v2.0.0 🎓

[![Next.js](https://img.shields.io/badge/Next.js-16.5-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![PWA Ready](https://img.shields.io/badge/PWA-Instalable-%2300aad2?style=for-the-badge)](https://web.dev/progressive-web-apps/)
[![Software Libre](https://img.shields.io/badge/Software-Libre-%23017C5B?style=for-the-badge)](https://es.wikipedia.org/wiki/Software_libre)

Una herramienta web y **PWA instalable** desarrollada para los estudiantes de la **Universidad Católica Sedes Sapientiae (UCSS)** que automatiza el cálculo del promedio ponderado y las evaluaciones continuas, ahora con arquitectura **HTTP/2 ultrarrápida (~1 s)** en su versión **2.0.0**.

> ⚠️ **Aviso Importante:** Esta es una herramienta **NO OFICIAL** creada por un estudiante. No está afiliada, respaldada ni autorizada por la Universidad Católica Sedes Sapientiae (UCSS).

## ✨ Novedades de la Versión 2.0.0

* ⚡ **Extracción Ultrarrápida (HTTP/2 Keep-Alive)**: Se reemplazó Chromium/Puppeteer por comunicación HTTP/2 directa sobre ASP.NET WebForms (`undici` + `tough-cookie` + `cheerio`) y precalentamiento automático (`/api/warmup`), reduciendo el tiempo de consulta de ~25 s a ~1 s.
* ☁️ **Sin Sleep en Vercel (y compatible con Render)**: Al eliminar Chromium, el proyecto pesa menos de 2 MB en serverless y puede desplegarse nativamente en **Vercel** (donde no se duerme) o en **Render** usando `RENDER=true`.
* 📱 **Descargable como App (PWA)**: Botón directo **"Descargar App"** para instalarla en Android, iPhone/iPad (Safari) y PC (Chrome/Edge/Brave) con carga instantánea del shell.
* 🔐 **Privacidad Estricta**: Tus credenciales y notas **NUNCA** se almacenan en bases de datos, archivos ni caché del Service Worker (`/api/*` siempre `NetworkOnly`, `CookieJar` efímero en memoria por solicitud y cierre de sesión asíncrono).
* 📊 **3 Modos de Cálculo**: *Sin calcular*, *Por habilitadas* y *Por publicadas*, conservando las fórmulas exactas (`EC 20% + E1 10% + E2 20% + E3 20% + EF 30%`).

## 🛠️ Tecnologías Utilizadas

* **Frontend & Backend**: [Next.js 16.5](https://nextjs.org/) (App Router, React 19.3, TypeScript)
* **Estilización**: [Tailwind CSS v4](https://tailwindcss.com/)
* **Motor HTTP/2 & Parsing**: [Undici](https://undici.nodejs.org/), [tough-cookie](https://github.com/salesforce/tough-cookie), [Cheerio](https://cheerio.js.org/)
* **Testing**: [Vitest](https://vitest.dev/)
* **PWA**: Web App Manifest nativo + Service Worker auditable (`public/sw.js`)

## 🚀 Cómo Usarlo (Para Estudiantes)

1. Ingresa a la aplicación desde tu navegador o instálala tocando **"Descargar App"**.
2. Escribe tu **usuario** y **contraseña** de la intranet UCSS (los mismos de `intranet.ucss.edu.pe`).
3. Haz clic en **"Obtener mis notas"**.
4. Cambia entre los modos de cálculo según necesites simular tus evaluaciones continuas.

**Tu sesión es 100% efímera.** El servidor consulta la intranet, entrega tus notas, cierra la sesión remota en segundo plano y destruye el `CookieJar` en memoria.

## 👨‍💻 Desarrollo Local y Despliegue

```bash
# 1. Clona el repositorio
git clone https://github.com/Soviet117/Promedios-UCSS.git
cd Promedios-UCSS

# 2. Instala las dependencias
npm install

# 3. Ejecuta las pruebas unitarias y linting
npm test
npm run lint

# 4. Inicia el servidor de desarrollo
npm run dev
```

### Despliegue en Vercel (Recomendado — Cero Sleep)
El repositorio incluye `vercel.json` configurado para ejecutar las funciones cerca de la ruta de red hacia Perú (`iad1`):
1. Importa el repositorio en [Vercel](https://vercel.com/).
2. Deja el comando de build por defecto (`npm run build`) sin variables obligatorias.
3. ¡Listo! La web carga desde CDN y las funciones no entran en hibernación.

### Despliegue en Render (Alternativo)
El script `render-build.sh` activa `RENDER=true` para compilar en modo `standalone`. Si quieres evitar que Render Free Tier entre en reposo en horario de clases, puedes definir la variable de repositorio `RENDER_WARMUP_URL` en GitHub Actions para activar el workflow `.github/workflows/keep-warm.yml`.

## 🤝 Contribuciones
Las sugerencias, reportes de errores (issues) y mejoras (pull requests) son bienvenidas.

Creado con 🧠 y ☕ por [Soviet117](https://github.com/Soviet117)
