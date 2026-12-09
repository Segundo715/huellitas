import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site';

// Se regenera cada hora para incluir a los animales recién publicados.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  return [
    { url: new URL('/adopta', site).toString(), changeFrequency: 'daily', priority: 1 },
  ];
}
