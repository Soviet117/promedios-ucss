'use client';

import type { PrediccionCurso } from '../types';
import { Icon } from './Icon';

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

  const reached = prediccion.estado === 'ya_aprobado';
  const pendingContinuas = prediccion.estado === 'pendiente_continuas';
  const impossible = prediccion.estado === 'inalcanzable';
  const title = reached
    ? 'Ya aprobaste'
    : pendingContinuas
      ? 'Vas bien, falta asegurar'
      : impossible
        ? 'Inalcanzable'
        : prediccion.modo === 'solo_ef'
          ? 'Solo falta EF'
          : 'Predictor post-parcial 2';

  return (
    <div className="rounded-xl border border-[#c7e0f7] bg-[#f2f8fd] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-active text-primary">
            <Icon name="target" size={17} />
          </span>
          <div>
            <div className="text-sm font-bold text-[#174779]">{title}</div>
            <div className="mt-0.5 text-sm text-muted">
              Base EC publicadas: <b className="text-ink">{prediccion.ecPublicadasUsada}</b>
            </div>
          </div>
        </div>

        {reached ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[12px] font-bold text-success">
            <Icon name="check" size={14} /> Meta alcanzada
          </span>
        ) : pendingContinuas ? (
          <div className="flex gap-1.5">
            {prediccion.modo === 'e3_y_ef' && prediccion.e3Sugerido !== undefined && (
              <span className="rounded-md bg-active px-2 py-1 text-sm font-bold text-primary">
                E3 p/asegurar: {prediccion.e3Sugerido}
              </span>
            )}
            {prediccion.efSugerido !== undefined && (
              <span className="rounded-md bg-active px-2 py-1 text-sm font-bold text-primary">
                EF p/asegurar: {prediccion.efSugerido}
              </span>
            )}
          </div>
        ) : (
          !impossible && (
            <div className="flex gap-1.5">
              {prediccion.modo === 'e3_y_ef' && prediccion.e3Sugerido !== undefined && (
                <span className="rounded-md bg-active px-2 py-1 text-sm font-bold text-primary">
                  E3: {prediccion.e3Sugerido}
                </span>
              )}
              {prediccion.efSugerido !== undefined && (
                <span className="rounded-md bg-active px-2 py-1 text-sm font-bold text-primary">
                  EF: {prediccion.efSugerido}
                </span>
              )}
            </div>
          )
        )}
      </div>

      {pendingContinuas && (
        <>
          <p className="mt-2 text-sm text-muted">
            Manteniendo tu EC ({prediccion.ecPublicadasUsada}) llevas{' '}
            <b className="text-ink">{prediccion.pfProyectado}</b>; pero faltan{' '}
            <b className="text-ink">{prediccion.continuasPendientes} EC</b> (piso actual:{' '}
            <b className="text-ink">{prediccion.puntosAsegurados?.toFixed(2)}</b>).
          </p>
          <button
            type="button"
            className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-active px-2 text-sm font-semibold text-primary transition-colors hover:bg-[#d2e8f6]"
            onClick={() => onSimularNotas(prediccion.e3Sugerido, prediccion.efSugerido)}
          >
            Simular mínimo en tabla <Icon name="arrow" size={16} />
          </button>
        </>
      )}

      {!reached && !pendingContinuas && !impossible && (
        <button
          type="button"
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-active px-2 text-sm font-semibold text-primary transition-colors hover:bg-[#d2e8f6]"
          onClick={() => onSimularNotas(prediccion.e3Sugerido, prediccion.efSugerido)}
        >
          Simular estas notas en tabla <Icon name="arrow" size={16} />
        </button>
      )}

      {impossible && (
        <p className="mt-2 text-sm text-muted">
          Con lo acumulado hasta ahora, ni con 20 se alcanza 10.50 (máximo{' '}
          <b className="text-ink">{prediccion.pfMaximoPosible}</b>).
        </p>
      )}
    </div>
  );
}
