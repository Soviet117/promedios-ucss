'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaInstallButtonProps {
  className?: string;
}

export default function PwaInstallButton({ className = '' }: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const iosDevice = /ipad|iphone|ipod/i.test(window.navigator.userAgent);

    // Defer estado inicial a microtask para evitar renders síncronos en efecto
    queueMicrotask(() => {
      setIsInstalled(standalone);
      setIsIos(iosDevice);
    });

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  // Solo mostrar si el navegador soporta instalación nativa o es iOS Safari
  if (!deferredPrompt && !isIos) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIos) {
      setShowIosGuide((prev) => !prev);
    }
  };

  return (
    <div className={`relative inline-flex flex-col items-stretch ${className}`}>
      <button
        type="button"
        onClick={handleInstallClick}
        className="px-3.5 py-2 bg-[rgba(0,170,210,0.08)] border border-[rgba(0,170,210,0.32)] text-[#5ac8e4] hover:bg-[rgba(0,170,210,0.16)] hover:border-[rgba(0,170,210,0.6)] hover:text-[#9de0f4] rounded font-mono text-xs transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <svg
          className="w-3.5 h-3.5 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Descargar App</span>
      </button>

      {showIosGuide && isIos && (
        <div className="mt-2 p-3 rounded bg-[#0b1118] border border-[rgba(0,170,210,0.35)] text-xs text-[#7aa3b4] leading-relaxed max-w-xs z-20">
          <p className="text-[#d0eaf4] font-medium mb-1">Instalar en iPhone / iPad:</p>
          <p>
            1. Toca el botón <strong className="text-[#00aad2]">Compartir</strong> en Safari.
            <br />
            2. Elige <strong className="text-[#00aad2]">Agregar a pantalla de inicio</strong>.
          </p>
        </div>
      )}
    </div>
  );
}
