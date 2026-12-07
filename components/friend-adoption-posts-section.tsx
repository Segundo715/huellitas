'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Heart, RefreshCw } from 'lucide-react';
import { listFriendAdoptionPosts, type FriendAdoptionPost } from '@/lib/data/friend-community';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { createFriendClient, getFriendPhotoUrl } from '@/lib/supabase/friend-client';

export function FriendAdoptionPostsSection() {
  const [posts, setPosts] = useState<FriendAdoptionPost[]>([]);
  const [client, setClient] = useState<ReturnType<typeof createFriendClient>>(null);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const friendClient = createFriendClient();
    setClient(friendClient);
    setConfigured(Boolean(friendClient));
    if (!friendClient) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      setPosts(await listFriendAdoptionPosts(friendClient));
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las adopciones compartidas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!configured && !loading) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">Publicaciones de adopción compartidas</h2>
          <p className="mt-1 text-sm text-muted-foreground">Publicaciones visibles y aprobadas, en solo lectura.</p>
        </div>
        {configured ? (
          <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Recargar adopciones compartidas">
            <RefreshCw className={loading ? 'animate-spin' : undefined} />
          </Button>
        ) : null}
      </div>

      {error ? (
        <Card><CardContent className="py-5 text-sm text-rose-700">{error}</CardContent></Card>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="overflow-hidden">
              <Skeleton className="h-44 w-full rounded-none" />
              <CardContent className="space-y-2 py-4"><Skeleton className="h-5 w-36" /><Skeleton className="h-4 w-48" /></CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No hay publicaciones de adopción compartidas.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => {
            const photoUrl = client ? getFriendPhotoUrl(post.image_url, client) : null;
            return (
              <Card key={post.id} className="overflow-hidden">
                {photoUrl ? (
                  <Image src={photoUrl} alt="Mascota en adopción" width={640} height={360} unoptimized className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 flex-col items-center justify-center gap-2 bg-accent text-accent-foreground">
                    <Heart aria-hidden="true" className="h-10 w-10" />
                    <span className="text-xs">Sin foto en esta publicación</span>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-3 text-base">
                    En adopción
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      <Heart aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                      {post.like_count}
                    </span>
                  </CardTitle>
                  <CardDescription>{new Date(post.created_at).toLocaleDateString('es-MX')}</CardDescription>
                </CardHeader>
                {post.description ? <CardContent className="pt-0 text-sm text-muted-foreground">{post.description}</CardContent> : null}
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
