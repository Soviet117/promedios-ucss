'use client';

import { Icon } from './Icon';
import { PRIMARY_BTN_CLASS, SURFACE_CLASS } from './Brand';

interface OfflineViewProps {
  onRetry: () => void;
}

export default function OfflineView({ onRetry }: OfflineViewProps) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <section className={`${SURFACE_CLASS} w-full max-w-sm p-6 text-center`}>
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-active text-primary">
          <Icon name="wifi" size={27} />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Sin conexión</h1>
        <p className="mt-2 text-sm text-muted">
          Conéctate a internet para volver a Promedios UCSS. Por privacidad, no guardamos
          credenciales ni notas en tu dispositivo.
        </p>
        <button type="button" className={`${PRIMARY_BTN_CLASS} mt-5 w-full`} onClick={onRetry}>
          Reintentar
        </button>
      </section>
    </main>
  );
}
