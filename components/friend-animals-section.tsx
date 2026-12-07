'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { PawPrint, RefreshCw } from 'lucide-react';
import { ageLabel, type PublicAnimal } from '@/lib/data/public-adoption';
import { listFriendAnimals } from '@/lib/data/friend-animals';
import { createFriendClient, getFriendPhotoUrl } from '@/lib/supabase/friend-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function FriendAnimalPhoto({ animal, client }: { animal: PublicAnimal; client: NonNullable<ReturnType<typeof createFriendClient>> }) {
  const photoUrl = getFriendPhotoUrl(animal.photo_webp, client);

  return photoUrl ? (
    <Image
      src={photoUrl}
      alt={animal.name}
      width={640}
      height={360}
      unoptimized
      className="h-44 w-full object-cover"
    />
  ) : (
    <div className="flex h-44 flex-col items-center justify-center gap-2 bg-accent text-accent-foreground">
      <PawPrint aria-hidden="true" className="h-10 w-10" />
      <span className="text-xs">Sin foto asociada</span>
    </div>
  );
}

export function FriendAnimalsSection({
  availableOnly = false,
  hideWhenUnconfigured = false,
}: {
  availableOnly?: boolean;
  hideWhenUnconfigured?: boolean;
} = {}) {
  const [animals, setAnimals] = useState<PublicAnimal[]>([]);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [error, setError] = useState('');
  const [client, setClient] = useState<ReturnType<typeof createFriendClient>>(null);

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
      setAnimals(await listFriendAnimals(friendClient, availableOnly));
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No se pudieron cargar los animales compartidos.');
    } finally {
      setLoading(false);
    }
  }, [availableOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  if (hideWhenUnconfigured && !configured && !loading) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">
            {availableOnly ? 'Animales en adopción de la base compartida' : 'Animales compartidos'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {availableOnly ? 'Solo animales con estado Disponible · solo lectura' : 'Solo lectura · datos públicos de la otra app'}
          </p>
        </div>
        {configured ? (
          <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Recargar animales compartidos">
            <RefreshCw className={loading ? 'animate-spin' : undefined} />
          </Button>
        ) : null}
      </div>

      {!configured ? (
        <Card>
          <CardContent className="py-5 text-sm text-muted-foreground">
            Configura las variables de Supabase de la otra app para mostrar sus animales aquí.
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-5 text-sm text-rose-700">{error}</CardContent>
        </Card>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="overflow-hidden">
              <Skeleton className="h-44 w-full rounded-none" />
              <CardContent className="space-y-2 py-4">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-48" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : animals.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {availableOnly ? 'No hay animales disponibles para adopción compartidos.' : 'No hay animales disponibles o reservados para compartir.'}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {animals.map((animal) => (
            <Card key={animal.id} className="overflow-hidden">
              {client ? <FriendAnimalPhoto animal={animal} client={client} /> : null}
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{animal.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {animal.type} · {animal.breed || 'Sin raza'} · {ageLabel(animal.age_years)}
                    </CardDescription>
                  </div>
                  <Badge variant={animal.status === 'Disponible' ? 'success' : 'info'}>{animal.status}</Badge>
                </div>
              </CardHeader>
              {animal.public_description ? (
                <CardContent className="pt-0 text-sm text-muted-foreground">{animal.public_description}</CardContent>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
