'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function installInstructions() {
  const userAgent = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(userAgent)) {
    return 'En Safari, toca Compartir y elige “Añadir a pantalla de inicio”.';
  }
  if (/android/i.test(userAgent)) {
    return 'En Chrome, abre el menú ⋮ y elige “Instalar app” o “Añadir a pantalla de inicio”.';
  }
  return 'En Chrome o Edge, usa el icono de instalación de la barra de direcciones o el menú del navegador y selecciona “Instalar Huellitas”.';
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;

    setInstalled(standalone);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleClick = async () => {
    if (!installPrompt) {
      setInstructions(installInstructions());
      setHelpOpen(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === 'accepted') setInstalled(true);
    } catch {
      toast.error('No se pudo iniciar la instalación. Intenta desde el menú del navegador.');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installed}
        title={installed ? 'Huellitas ya está instalada' : 'Descargar o instalar Huellitas'}
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-70"
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">{installed ? 'Instalada' : 'Descargar app'}</span>
        <span className="sr-only sm:hidden">{installed ? 'App instalada' : 'Descargar app'}</span>
      </button>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Instala Huellitas</DialogTitle>
            <DialogDescription>
              La app se instala desde el navegador y queda disponible en tu pantalla de inicio.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm leading-relaxed">{instructions}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
