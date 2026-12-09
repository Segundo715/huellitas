import { Download } from 'lucide-react';
export function DownloadAppButton() {
  return (
    <a
      href="/Huellitas.apk"
      download="Huellitas.apk"
      title="Descargar la app Android de Huellitas"
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Download className="h-4 w-4" />
      <span className="hidden sm:inline">Descargar APK</span>
      <span className="sr-only sm:hidden">Descargar APK de Huellitas</span>
    </a>
  );
}
