'use client';

import { useEffect, useState } from 'react';
import { Icon } from '../Icon';
import { PRIMARY_BTN_CLASS } from '../Brand';

interface LoginFormRealProps {
  cargando: boolean;
  error: string | null;
  usuario: string;
  password: string;
  onUsuarioChange: (usuario: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

const INPUT_CLASS =
  'min-h-12 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-primary';

export default function LoginFormReal({
  cargando,
  error,
  usuario,
  password,
  onUsuarioChange,
  onPasswordChange,
  onSubmit,
}: LoginFormRealProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [mostrarAdvertencia, setMostrarAdvertencia] = useState(false);

  useEffect(() => {
    if (!cargando) {
      queueMicrotask(() => setMostrarAdvertencia(false));
      return;
    }

    const timer = setTimeout(() => {
      setMostrarAdvertencia(true);
    }, 10000);

    return () => clearTimeout(timer);
  }, [cargando]);

  return (
    <form className="mt-6 grid gap-4" onSubmit={onSubmit}>
      <label className="grid gap-1.5 text-sm font-semibold">
        Usuario
        <input
          type="text"
          value={usuario}
          onChange={(e) => onUsuarioChange(e.target.value)}
          className={INPUT_CLASS}
          placeholder="Ej.: 2023102302"
          autoComplete="username"
          required
          disabled={cargando}
        />
      </label>

      <label className="grid gap-1.5 text-sm font-semibold">
        Contraseña
        <span className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            className={`${INPUT_CLASS} pr-12`}
            placeholder="Tu contraseña de intranet"
            autoComplete="current-password"
            required
            disabled={cargando}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={showPassword}
            disabled={cargando}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted hover:text-primary"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            <Icon name="eye" size={18} />
          </button>
        </span>
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-[#fff1f2] p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <button type="submit" className={PRIMARY_BTN_CLASS} disabled={cargando}>
        {cargando ? 'Obteniendo notas…' : 'Obtener mis notas'}
        <Icon name="arrow" size={17} />
      </button>

      {cargando && (
        <div className="grid gap-2">
          <progress
            aria-label="Obteniendo notas desde la intranet UCSS"
            className="h-2 w-full accent-primary"
          />
          {mostrarAdvertencia && (
            <p className="rounded-lg border border-[#fde68a] bg-[#fffbeb] p-3 text-xs text-[#92400e]">
              La intranet o el servidor está tardando más de lo habitual.{' '}
              <b>Si demora demasiado, recarga la página.</b>
            </p>
          )}
        </div>
      )}
    </form>
  );
}
