'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { HeartHandshake, MapPin, RefreshCw, ShieldAlert, Siren } from 'lucide-react';
import { getFriendPendingAdoptionCount, listFriendCitizenReports, listFriendFundraisingEvents, listFriendSosAlerts, type FriendCitizenReport, type FriendFundraisingEvent, type FriendSosAlert } from '@/lib/data/friend-community';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { createFriendClient, getFriendPhotoUrl } from '@/lib/supabase/friend-client';

type CommunityData = {
  sosAlerts: FriendSosAlert[];
  reports: FriendCitizenReport[];
  pendingAdoptions: number;
  fundraisingEvents: FriendFundraisingEvent[];
};

const EMPTY_DATA: CommunityData = { sosAlerts: [], reports: [], pendingAdoptions: 0, fundraisingEvents: [] };

function eventDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-MX');
}

export function FriendCommunityAlertsSection() {
  const [data, setData] = useState(EMPTY_DATA);
  const [client, setClient] = useState<ReturnType<typeof createFriendClient>>(null);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    const friendClient = createFriendClient();
    setClient(friendClient);
    setConfigured(Boolean(friendClient));
    if (!friendClient) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const failed: string[] = [];
    const safe = async <T,>(label: string, task: Promise<T>, fallback: T) => {
      try {
        return await task;
      } catch (error) {
        failed.push(`${label}: ${error instanceof Error ? error.message : 'error desconocido'}`);
        return fallback;
      }
    };

    const [sosAlerts, reports, pendingAdoptions, fundraisingEvents] = await Promise.all([
      safe('SOS', listFriendSosAlerts(friendClient), []),
      safe('reportes', listFriendCitizenReports(friendClient), []),
      safe('adopciones', getFriendPendingAdoptionCount(friendClient), 0),
      safe('eventos solidarios', listFriendFundraisingEvents(friendClient), []),
    ]);

    setData({ sosAlerts, reports, pendingAdoptions, fundraisingEvents });
    setErrors(failed);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!configured && !loading) return null;

  const hasItems = data.sosAlerts.length > 0 || data.reports.length > 0 || data.pendingAdoptions > 0 || data.fundraisingEvents.length > 0;

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">Alertas y apoyos compartidos</h2>
          <p className="mt-1 text-sm text-muted-foreground">Solo reportes públicos, sin teléfonos ni datos de contacto.</p>
        </div>
        {configured ? (
          <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Recargar alertas compartidas">
            <RefreshCw className={loading ? 'animate-spin' : undefined} />
          </Button>
        ) : null}
      </div>

      {errors.length > 0 ? (
        <Card><CardContent className="py-4 text-sm text-amber-800">{errors.join(' ')}</CardContent></Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-64 w-full rounded-2xl" />)}
        </div>
      ) : !hasItems ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">No hay alertas o apoyos compartidos pendientes.</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.sosAlerts.map((alert) => {
            const photoUrl = client ? getFriendPhotoUrl(alert.image_url, client) : null;
            return (
              <Card key={`sos-${alert.id}`} className="overflow-hidden">
                {photoUrl ? (
                  <Image src={photoUrl} alt="Foto del reporte SOS" width={640} height={360} unoptimized className="h-44 w-full object-cover" />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-rose-50 text-rose-700"><Siren aria-hidden="true" className="h-10 w-10" /></div>
                )}
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">Alerta SOS</CardTitle>
                    <Badge variant={alert.status === 'OPEN' ? 'danger' : 'warning'}>{alert.status === 'OPEN' ? 'Abierta' : 'En atención'}</Badge>
                  </div>
                  <CardDescription>{new Date(alert.created_at).toLocaleDateString('es-MX')}</CardDescription>
                </CardHeader>
                {alert.description ? <CardContent className="space-y-2 pt-0 text-sm text-muted-foreground">
                  <p>{alert.description}</p>
                  {alert.latitude != null && alert.longitude != null ? (
                    <p className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> Zona aproximada: {alert.latitude}, {alert.longitude}</p>
                  ) : null}
                </CardContent> : null}
              </Card>
            );
          })}

          {data.reports.map((report) => (
            <Card key={`report-${report.id}`}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base"><ShieldAlert className="h-4 w-4 text-amber-600" /> {report.type}</CardTitle>
                  <Badge variant={report.priority === 'Alta' ? 'danger' : 'warning'}>{report.priority}</Badge>
                </div>
                <CardDescription>{report.status} · {new Date(report.created_at).toLocaleDateString('es-MX')}</CardDescription>
              </CardHeader>
            </Card>
          ))}

          {data.pendingAdoptions > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><HeartHandshake className="h-4 w-4 text-primary" /> Solicitudes de adopción</CardTitle>
                <CardDescription>{data.pendingAdoptions} pendiente{data.pendingAdoptions === 1 ? '' : 's'} en el refugio compartido.</CardDescription>
              </CardHeader>
            </Card>
          ) : null}

          {data.fundraisingEvents.map((event) => (
            <Card key={`fundraising-${event.id}`}>
              <CardHeader>
                <CardTitle className="text-base">{event.title}</CardTitle>
                <CardDescription>Evento solidario · {eventDate(event.event_date)}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-muted-foreground">
                Meta de recaudación: {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(event.fundraising_goal)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
