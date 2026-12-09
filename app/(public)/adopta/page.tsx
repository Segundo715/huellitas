import type { Metadata } from 'next';
import { AdoptionCatalog } from '@/components/public/adoption-catalog';

export const metadata: Metadata = {
  title: 'Publicaciones de adopción',
  description: 'Conoce las publicaciones de adopción compartidas y envía una solicitud para obtener más información.',
  alternates: { canonical: '/adopta' },
  openGraph: {
    title: 'Adopta en Huellitas',
    description: 'Conoce las publicaciones de adopción compartidas y envía tu solicitud.',
  },
  twitter: { card: 'summary_large_image' },
};

export default function AdoptaPage() {
  return <AdoptionCatalog />;
}
