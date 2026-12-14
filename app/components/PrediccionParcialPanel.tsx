'use client';

import type { PrediccionCurso } from '../types';

interface PrediccionParcialPanelProps {
  prediccion: PrediccionCurso;
  onSimularNotas: (e3?: number, ef?: number) => void;
}

export default function PrediccionParcialPanel({
  prediccion,
  onSimularNotas,
}: PrediccionParcialPanelProps) {
  if (!prediccion.activo || prediccion.estado === 'inactivo') {
    return null;
  }

  return (
    <div className="mt-3 p-3 rounded-lg bg-[#0b1118] border border-[rgba(0,170,210,0.28)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#00aad2]">
          {'>'} Predicción para aprobar (≥ 10.50)
        </span>
        <span className="text-[11px] font-mono text-[#7aa3b4] bg-[rgba(0,170,210,0.08)] border border-[rgba(0,170,210,0.18)] px-2 py-0.5 rounded">
          EC pub: {prediccion.ecPublicadasUsada}
        </span>
      </div>

      {prediccion.estado === 'alcanzable' && prediccion.modo === 'e3_y_ef' && (
        <div className="space-y-2">
          <p className="text-xs text-[#7aa3b4]">
            Con tu <span className="text-[#d0eaf4]">Parcial 2</span> y tus continuas publicadas, necesitas mínimo:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-2.5 py-1 rounded bg-[#111820] border border-[rgba(0,170,210,0.22)] text-xs font-mono">
              <span className="text-[#7aa3b4]">E3: </span>
              <span className="text-[#4ec9b0] font-bold">{prediccion.e3Sugerido}</span>
            </div>
            <div className="px-2.5 py-1 rounded bg-[#111820] border border-[rgba(0,170,210,0.22)] text-xs font-mono">
              <span className="text-[#7aa3b4]">EF: </span>
              <span className="text-[#4ec9b0] font-bold">{prediccion.efSugerido}</span>
            </div>
            <span className="text-[11px] font-mono text-[#3d6070]">
              (PF {prediccion.pfProyectado} • parejo {prediccion.notaParejaDecimal})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSimularNotas(prediccion.e3Sugerido, prediccion.efSugerido)}
            className="mt-1 px-2.5 py-1 rounded bg-[rgba(0,170,210,0.1)] border border-[rgba(0,170,210,0.35)] text-[#5ac8e4] hover:bg-[rgba(0,170,210,0.18)] hover:text-[#d0eaf4] text-[11px] font-mono transition-colors cursor-pointer"
          >
            Simular estas notas en tabla
          </button>
        </div>
      )}

      {prediccion.estado === 'alcanzable' && prediccion.modo === 'solo_ef' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-2.5 py-1 rounded bg-[#111820] border border-[rgba(0,170,210,0.22)] text-xs font-mono">
              <span className="text-[#7aa3b4]">EF mínimo: </span>
              <span className="text-[#4ec9b0] font-bold">{prediccion.efSugerido}</span>
            </div>
            <span className="text-[11px] font-mono text-[#3d6070]">
              (PF proyectado {prediccion.pfProyectado})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSimularNotas(undefined, prediccion.efSugerido)}
            className="px-2.5 py-1 rounded bg-[rgba(0,170,210,0.1)] border border-[rgba(0,170,210,0.35)] text-[#5ac8e4] hover:bg-[rgba(0,170,210,0.18)] hover:text-[#d0eaf4] text-[11px] font-mono transition-colors cursor-pointer"
          >
            Simular EF en tabla
          </button>
        </div>
      )}

      {prediccion.estado === 'ya_aprobado' && (
        <p className="text-xs text-[#4ec9b0]">
          Ya aseguraste ≥ 10.50 con lo acumulado hasta ahora ({prediccion.pfProyectado}) usando tus continuas publicadas.
        </p>
      )}

      {prediccion.estado === 'inalcanzable' && (
        <p className="text-xs text-amber-300/90 leading-relaxed">
          Con tu EC publicada actual ({prediccion.ecPublicadasUsada}), sacando 20 en lo pendiente alcanzarías{' '}
          <span className="font-mono font-bold">{prediccion.pfMaximoPosible}</span>. Necesitas subir tus próximas continuas.
        </p>
      )}
    </div>
  );
}
