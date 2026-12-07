'use client';

import { useCallback, useEffect, useState } from 'react';
import { Heart, RefreshCw } from 'lucide-react';
import { listFriendAdoptionPosts, type FriendAdoptionPost } from '@/lib/data/friend-community';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { createFriendClient } from '@/lib/supabase/friend-client';

export function FriendAdoptionLikesSection() {
  const [posts, setPosts] = useState<FriendAdoptionPost[]>([]);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const client = createFriendClient();
    setConfigured(Boolean(client));
    if (!client) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      setPosts(await listFriendAdoptionPosts(client));
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los likes compartidos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!configured && !loading) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Heart aria-hidden="true" className="h-5 w-5 fill-rose-500 text-rose-500" />
            Likes de adopciones compartidas
          </CardTitle>
          <CardDescription>Conteos anónimos por publicación de la app de tu amigo; no son solicitudes formales.</CardDescription>
        </div>
        {configured ? (
          <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Recargar likes compartidos">
            <RefreshCw className={loading ? 'animate-spin' : undefined} />
          </Button>
        ) : null}
      </CardHeader>

      {error ? (
        <CardContent className="text-sm text-rose-700">{error}</CardContent>
      ) : loading ? (
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}
        </CardContent>
      ) : posts.length === 0 ? (
        <CardContent className="text-sm text-muted-foreground">No hay publicaciones de adopción compartidas.</CardContent>
      ) : (
        <CardContent>
          <div className="divide-y">
            {posts.map((post) => (
              <div key={post.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium">Publicación de adopción</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {post.description || new Date(post.created_at).toLocaleDateString('es-MX')}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  <Heart aria-hidden="true" className="h-4 w-4 fill-current" />
                  {post.like_count}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
