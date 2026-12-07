import type { Metadata } from 'next';
import { FriendAdoptionPostProfile } from '@/components/public/friend-adoption-post-profile';

export const metadata: Metadata = {
  title: 'Adopción compartida',
  description: 'Conoce una publicación de adopción compartida y envía tu solicitud.',
};

export default async function SharedAdoptionPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FriendAdoptionPostProfile id={id} />;
}
