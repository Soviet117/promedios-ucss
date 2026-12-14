'use client';

import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { OUTLINE_BTN_CLASS, PRIMARY_BTN_CLASS, SURFACE_CLASS } from './Brand';

interface InstallDialogProps {
  onClose: () => void;
}

export default function InstallDialog({ onClose }: InstallDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="install-title"
      className={`${SURFACE_CLASS} fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md p-5 text-ink backdrop:bg-[#174779]/25 sm:p-6`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-active text-primary">
          <Icon name="phone" />
        </span>
        <button
          type="button"
          aria-label="Cerrar guía"
          className={OUTLINE_BTN_CLASS}
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <h2 id="install-title" className="mt-4 text-xl font-bold">
        Descargar App
      </h2>
      <p className="mt-2 text-sm text-muted">
        Instala Promedios UCSS desde tu navegador, sin pasar por una tienda.
      </p>
      <div className="mt-4 space-y-3 text-sm">
        <p>
          <b>iPhone o iPad:</b> abre esta página en Safari, toca <b>Compartir</b>, selecciona{' '}
          <b>Añadir a pantalla de inicio</b> y confirma.
        </p>
        <p>
          <b>Android o PC:</b> abre el menú del navegador y busca <b>Instalar aplicación</b> o{' '}
          <b>Añadir a pantalla de inicio</b>.
        </p>
      </div>
      <button
        type="button"
        className={`${PRIMARY_BTN_CLASS} mt-5 w-full`}
        onClick={() => ref.current?.close()}
      >
        Entendido
      </button>
    </dialog>
  );
}
