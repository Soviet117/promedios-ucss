'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { OUTLINE_BTN_CLASS } from './Brand';
import InstallDialog from './InstallDialog';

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
  const [installOpen, setInstallOpen] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    queueMicrotask(() => {
      setIsInstalled(standalone);
    });

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallOpen(false);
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

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      const event = deferredPrompt;
      setDeferredPrompt(null);
      try {
        await event.prompt();
        const choice = await event.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
        return;
      } catch {
        // Fallback a guía de instalación
      }
    }

    setInstallOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={`${OUTLINE_BTN_CLASS} text-primary ${className}`}
      >
        <Icon name="download" size={17} /> Descargar App
      </button>
      {installOpen && <InstallDialog onClose={() => setInstallOpen(false)} />}
    </>
  );
}
