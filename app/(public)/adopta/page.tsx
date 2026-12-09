import type { Metadata } from 'next';
import { AdoptionCatalog } from '@/components/public/adoption-catalog';

export const metadata: Metadata = {
  title: 'Animales en adopción',
  description: 'Conoce los animales disponibles de Huellitas y las publicaciones de adopción compartidas. Revisa cada historia y envía tu solicitud.',
  alternates: { canonical: '/adopta' },
  openGraph: {
    title: 'Adopta en Huellitas',
    description: 'Animales disponibles de Huellitas y publicaciones de adopción compartidas.',
  },
  twitter: { card: 'summary_large_image' },
};

export default function AdoptaPage() {
  return <AdoptionCatalog />;
}
