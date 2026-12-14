'use client';

import LoginFormReal from './LoginFormReal';
import PwaInstallButton from '../PwaInstallButton';
import { Brand, SURFACE_CLASS } from '../Brand';
import { Icon } from '../Icon';
import { APP_VERSION } from '@/lib/version';

interface LoginFormProps {
  cargando: boolean;
  error: string | null;
  usuario: string;
  password: string;
  onLoginReal: (usuario: string, password: string) => Promise<void>;
  onUsuarioChange: (usuario: string) => void;
  onPasswordChange: (password: string) => void;
}

export default function LoginForm({
  cargando,
  error,
  usuario,
  password,
  onLoginReal,
  onUsuarioChange,
  onPasswordChange,
}: LoginFormProps) {
  const handleEmailLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const email = 'adixontisg31@gmail.com';
    const subject = 'PROMEDIOS UCSS | Sugerencias o Criticas Constructivas';
    const userAgent =
      navigator.userAgent ||
      navigator.vendor ||
      (window as Window & { opera?: string }).opera ||
      '';
    const isMobile = /android|ipad|iphone|ipod|iemobile|wpdesktop/i.test(userAgent);

    const url = isMobile
      ? `mailto:${email}?subject=${encodeURIComponent(subject)}`
      : `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${encodeURIComponent(subject)}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLoginReal(usuario, password);
  };

  return (
    <main className="grid min-h-dvh place-items-center p-4 sm:p-8">
      <div
        className={`${SURFACE_CLASS} grid w-full max-w-[900px] overflow-hidden md:grid-cols-[1.12fr_1fr]`}
      >
        <section className="border-t-4 border-[#8fc5ee] px-5 py-7 sm:p-9">
          <Brand />
          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            Calcula y simula tus notas al instante
          </h1>
          <p className="mt-2 text-sm text-muted">
            Ingresa con tus credenciales de la intranet UCSS.
          </p>

          <LoginFormReal
            cargando={cargando}
            error={error}
            usuario={usuario}
            password={password}
            onUsuarioChange={onUsuarioChange}
            onPasswordChange={onPasswordChange}
            onSubmit={handleSubmit}
          />
        </section>

        <aside className="flex flex-col justify-center border-t border-[#cfe2f2] bg-[#f2f8fd] p-5 sm:p-9 md:border-t-0 md:border-l">
          <span className="grid size-11 place-items-center rounded-xl bg-[#d2e8f6] text-primary">
            <Icon name="info" />
          </span>
          <h2 className="mt-4 text-xl font-bold">Antes de ingresar</h2>

          <ul className="mt-4 grid gap-4 text-sm text-muted">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary">
                <Icon name="checkCircle" size={17} />
              </span>
              <span>Cierra sesión en intranet antes de ingresar</span>
            </li>

            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary">
                <Icon name="checkCircle" size={17} />
              </span>
              <span>
                Tus credenciales nunca se guardan —{' '}
                <a
                  href="https://github.com/Soviet117/Promedios-UCSS.git"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  Código Open Source
                </a>
              </span>
            </li>

            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-primary">
                <Icon name="checkCircle" size={17} />
              </span>
              <span>
                Sugerencias:
                <a
                  href="mailto:adixontisg31@gmail.com"
                  onClick={handleEmailLinkClick}
                  className="flex min-h-11 w-fit items-center break-all text-primary underline"
                >
                  adixontisg31@gmail.com
                </a>
              </span>
            </li>
          </ul>

          <PwaInstallButton className="mt-3 w-fit border-[#8bb9e5]!" />

          <p className="mt-4 text-sm text-muted">
            <b>v{APP_VERSION}</b> · Herramienta no oficial
          </p>
        </aside>
      </div>
    </main>
  );
}
