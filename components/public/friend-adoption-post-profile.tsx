'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Heart, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { PublicAdoptionRequestForm } from '@/components/public/animal-profile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getFriendAdoptionPost,
  type FriendAdoptionPost,
} from '@/lib/data/friend-community';
import { submitSharedAdoptionRequest } from '@/lib/data/public-adoption';
import { createClient } from '@/lib/supabase/client';
import { createFriendClient, getFriendPhotoUrl } from '@/lib/supabase/friend-client';
import { useFavorites } from '@/lib/use-favorites';

export function FriendAdoptionPostProfile({ id }: { id: string }) {
  const [post, setPost] = useState<FriendAdoptionPost | null>(null);
  const [friendClient, setFriendClient] = useState<ReturnType<typeof createFriendClient>>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const favorites = useFavorites();
  const favoriteId = `friend-post:${id}`;

  useEffect(() => {
    let active = true;
    const client = createFriendClient();
    setFriendClient(client);

    if (!client) {
      setError('No se pudo conectar con las publicaciones compartidas.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    getFriendAdoptionPost(client, id)
      .then((sharedPost) => {
        if (!active) return;
        if (!sharedPost) {
          setError('Esta publicación ya no está disponible.');
          return;
        }
        setPost(sharedPost);
        setError('');
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'No pudimos cargar esta publicación.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (post) document.title = 'Adopción compartida · Huellitas';
  }, [post]);

  const share = async () => {
    if (!post) return;
    const url = window.location.href;
    const text = 'Una mascota busca hogar en Huellitas 🐾';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Adopción compartida · Huellitas', text, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Enlace copiado');
      }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === 'AbortError') return;
      toast.error('No se pudo compartir el enlace.');
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-3xl bg-muted" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-36 animate-pulse rounded-3xl bg-muted" />
            <div className="h-64 animate-pulse rounded-3xl bg-muted" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !post || !friendClient) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Heart className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-bold">No encontramos esta publicación</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error || 'Intenta volver al catálogo de adopción.'}</p>
        <Button className="mt-6" asChild>
          <Link href="/adopta#animales"><ArrowLeft /> Volver al catálogo</Link>
        </Button>
      </main>
    );
  }

  const photoUrl = getFriendPhotoUrl(post.image_url, friendClient);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-8 lg:pb-12">
      <Button variant="ghost" asChild>
        <Link href="/adopta#animales"><ArrowLeft /> Volver a adopciones</Link>
      </Button>

      <div className="mt-5 grid gap-8 lg:grid-cols-2 lg:items-start">
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-3xl border bg-muted shadow-card">
            {photoUrl ? (
              <Image src={photoUrl} alt="Mascota de la publicación de adopción" fill unoptimized className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" priority />
            ) : (
              <div className="flex h-full items-center justify-center bg-accent text-accent-foreground">
                <Heart aria-hidden="true" className="h-16 w-16 opacity-60" />
              </div>
            )}
            <div className="absolute right-4 top-4">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Compartir publicación"
                onClick={() => void share()}
              >
                <Share2 />
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Badge variant="info">Publicación de la app compartida</Badge>
            <Button
              type="button"
              variant={favorites.isFavorite(favoriteId) ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => favorites.toggle(favoriteId)}
              aria-pressed={favorites.isFavorite(favoriteId)}
            >
              <Heart className={favorites.isFavorite(favoriteId) ? 'fill-current text-rose-600' : undefined} />
              {favorites.isFavorite(favoriteId) ? 'Guardada' : 'Guardar'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Publicada el {new Date(post.created_at).toLocaleDateString('es-MX')} · {post.like_count} favoritos en la app compartida
          </p>
        </div>

        <div className="space-y-5">
          <header>
            <p className="text-sm font-semibold text-primary">Adopción compartida</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">Esta mascota busca hogar</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Tu solicitud llegará al equipo de Huellitas para darle seguimiento a esta publicación.
            </p>
          </header>

          <section className="rounded-3xl border bg-card p-6 shadow-card">
            <h2 className="font-display text-xl font-bold">Su historia</h2>
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {post.description || 'La publicación no incluye una descripción adicional.'}
            </p>
          </section>

          <PublicAdoptionRequestForm
            targetName="la mascota de esta publicación"
            onSubmit={(values) => submitSharedAdoptionRequest(createClient(), post.id, values)}
          />
        </div>
      </div>
    </main>
  );
}
