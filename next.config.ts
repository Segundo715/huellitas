import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

// Política de contenido: solo este sitio y Supabase. Next necesita scripts y estilos en línea; el modo
// desarrollo además requiere eval. El mapa de reportes usa un iframe de OpenStreetMap.
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co" + (isDev ? ' ws://localhost:* http://localhost:*' : ''),
  'frame-src https://www.openstreetmap.org',
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

// Cabeceras de seguridad para todas las respuestas.
const securityHeaders = [
  // Impide que otros sitios metan la app en un iframe (clickjacking).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), browsing-topics=()' },
  // Solo tiene efecto bajo HTTPS (producción).
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  // Hay otro package-lock.json en la carpeta de arriba; la raíz es esta.
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/Huellitas.apk',
        headers: [{ key: 'Content-Disposition', value: 'attachment; filename="Huellitas.apk"' }],
      },
    ];
  },
};

export default nextConfig;
