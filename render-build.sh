#!/bin/bash
set -e

echo "🔄 Iniciando build rápido de Promedios UCSS v2.0.0 para Render..."
export RENDER=true

npm ci
npm run build

echo "✅ Build completado exitosamente en segundos (sin Chromium)!"
