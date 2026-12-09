'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, RefreshCw } from 'lucide-react';
import { FavoriteButton } from '@/components/public/animal-card';
import { Tilt } from '@/components/public/tilt';
import { listFriendAdoptionPosts, type FriendAdoptionPost } from '@/lib/data/friend-community';
import { normalize } from '@/lib/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { createFriendClient, getFriendPhotoUrl } from '@/lib/supabase/friend-client';

type FeedProps = { publicCatalog?: false };
export type FriendAdoptionHeroPost = { id: string; description: string | null; photoUrl: string };
type CatalogProps = {
  publicCatalog: true;
  search: string;
  onlyFavorites: boolean;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onHeroPostsLoaded?: (posts: FriendAdoptionHeroPost[]) => void;
};

const HERO_SLOTS = [
  'left-0 top-8 h-56 w-56 -rotate-6',
  'right-6 top-0 h-44 w-44 rotate-6',
  'bottom-0 left-20 h-48 w-48 rotate-3',
  'bottom-0 right-0 h-52 w-52 -rotate-3',
];

export function FriendAdoptionHeroCollage({ posts }: { posts: FriendAdoptionHeroPost[] }) {
  if (!posts.length) return null;

  return (
    <>
      <div role="region" aria-label="Fotos de adopciones compartidas" className="relative hidden h-[27rem] [perspective:1000px] lg:block">
        {posts.slice(0, 4).map((post, index) => (
          <div key={post.id} className={`float-card absolute ${HERO_SLOTS[index]}`} style={{ animationDelay: `${index * -1.4}s` }}>
            <Link
              href={`/adopta/compartida/${post.id}`}
              aria-label="Ver publicación compartida de adopción"
              className="group relative block h-full w-full overflow-hidden rounded-3xl border-4 border-card shadow-lift transition-transform duration-500 hover:z-10 hover:scale-105"
            >
              <Image src={post.photoUrl} alt="Mascota en adopción" width={640} height={640} unoptimized className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <span className="line-clamp-2 absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-3 pt-10 text-sm font-bold text-white">
                {post.description?.trim() || 'En adopción'}
              </span>
            </Link>
          </div>
        ))}
      </div>
      <div className="mt-6 flex gap-3 overflow-hidden lg:hidden">
        {posts.slice(0, 4).map((post) => (
          <Link key={post.id} href={`/adopta/compartida/${post.id}`} aria-label="Ver publicación compartida de adopción" className="relative aspect-square w-36 shrink-0 overflow-hidden rounded-2xl border-2 border-card shadow-card">
            <Image src={post.photoUrl} alt="Mascota en adopción" width={320} height={320} unoptimized className="h-full w-full object-cover" />
          </Link>
        ))}
      </div>
    </>
  );
}

export function FriendAdoptionPostsSection(props: FeedProps | CatalogProps = {}) {
  const [posts, setPosts] = useState<FriendAdoptionPost[]>([]);
  const [client, setClient] = useState<ReturnType<typeof createFriendClient>>(null);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const catalogProps = props.publicCatalog === true ? props : null;
  const onHeroPostsLoaded = catalogProps?.onHeroPostsLoaded;

  const load = useCallback(async () => {
    const friendClient = createFriendClient();
    setClient(friendClient);
    setConfigured(Boolean(friendClient));
    if (!friendClient) {
      onHeroPostsLoaded?.([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const friendPosts = await listFriendAdoptionPosts(friendClient);
      setPosts(friendPosts);
      onHeroPostsLoaded?.(friendPosts.flatMap((post) => {
        const photoUrl = getFriendPhotoUrl(post.image_url, friendClient);
        return photoUrl ? [{ id: post.id, description: post.description, photoUrl }] : [];
      }));
      setError('');
    } catch (loadError) {
      onHeroPostsLoaded?.([]);
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar las adopciones compartidas.');
    } finally {
      setLoading(false);
    }
  }, [onHeroPostsLoaded]);

  useEffect(() => {
    void load();
  }, [load]);

  const search = catalogProps ? normalize(catalogProps.search.trim()) : '';
  const visiblePosts = posts.filter((post) => {
    if (!catalogProps) return true;
    const favoriteId = `friend-post:${post.id}`;
    return (!search || normalize(post.description ?? '').includes(search))
      && (!catalogProps.onlyFavorites || catalogProps.favoriteIds.includes(favoriteId));
  });

  if (!configured && !loading) {
    if (!catalogProps) return null;
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Las publicaciones de adopción compartidas no están disponibles en este momento.
        </CardContent>
      </Card>
    );
  }

  if (catalogProps) {
    return (
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold">Publicaciones de adopción compartidas</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fotos y publicaciones visibles de la app compartida.</p>
            {!loading && !error ? (
              <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
                {visiblePosts.length} {visiblePosts.length === 1 ? 'publicación' : 'publicaciones'}
              </p>
            ) : null}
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="aspect-[4/5] w-full rounded-3xl" />)}
          </div>
        ) : visiblePosts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {posts.length ? 'No hay publicaciones que coincidan con la búsqueda o los favoritos.' : 'No hay publicaciones de adopción compartidas.'}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePosts.map((post) => {
              const photoUrl = client ? getFriendPhotoUrl(post.image_url, client) : null;
              const favoriteId = `friend-post:${post.id}`;
              const favorite = catalogProps.favoriteIds.includes(favoriteId);

              return (
                <Tilt key={post.id}>
                  <Link href={`/adopta/compartida/${post.id}`} className="group block h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition-shadow duration-300 hover:shadow-lift">
                    <div className="shine relative aspect-square overflow-hidden">
                      {photoUrl ? (
                        <Image src={photoUrl} alt="Mascota en adopción" width={640} height={640} unoptimized className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-100 via-indigo-50 to-orange-100 text-primary dark:from-sky-500/10 dark:via-indigo-500/10 dark:to-orange-500/10">
                          <Heart aria-hidden="true" className="h-14 w-14 opacity-60" />
                        </div>
                      )}
                      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
                      <FavoriteButton
                        active={favorite}
                        onToggle={() => catalogProps.onToggleFavorite(favoriteId)}
                        name="publicación de adopción compartida"
                        className="absolute right-3 top-3"
                      />
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                        <h3 className="font-display text-2xl font-extrabold drop-shadow">En adopción</h3>
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">
                          {new Date(post.created_at).toLocaleDateString('es-MX')}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <p className="line-clamp-3 text-sm">{post.description || 'Publicación de adopción compartida.'}</p>
                      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-muted-foreground">App compartida</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                          <Heart aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                          {post.like_count}
                        </span>
                      </div>
                    </div>
                  </article>
                  </Link>
                </Tilt>
              );
            })}
          </div>
        )}
      </section>
    );
  }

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
