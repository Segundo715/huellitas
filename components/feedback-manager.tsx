'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  KeyRound,
  Lightbulb,
  Mail,
  MessageSquareText,
  RefreshCw,
  Send,
  Smartphone,
  LogOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, ErrorBanner } from '@/components/states';
import { FilterChip, PageHeader, StatCard } from '@/components/page-header';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  listFeedback,
  MAX_RESPONSE_LENGTH,
  resolveFeedback,
  STATUS_LABELS,
  TYPE_LABELS,
  type FeedbackItem,
  type FeedbackStatus,
  type FeedbackType,
} from '@/lib/data/feedback';
import { timeAgo } from '@/lib/data/reports';
import { createClient } from '@/lib/supabase/client';
import { createFriendClient } from '@/lib/supabase/friend-client';

const STATUS_FILTERS: Array<{ label: string; value: FeedbackStatus | 'todos' }> = [
  { label: 'Nuevos', value: 'nuevo' },
  { label: 'En revisión', value: 'en_revision' },
  { label: 'Resueltos', value: 'resuelto' },
  { label: 'Descartados', value: 'descartado' },
  { label: 'Todos', value: 'todos' },
];

const TYPE_FILTERS: Array<{ label: string; value: FeedbackType | 'todos' }> = [
  { label: 'Todo', value: 'todos' },
  { label: 'Sugerencias', value: 'sugerencia' },
  { label: 'Quejas', value: 'queja' },
  { label: 'Errores', value: 'error' },
];

const TYPE_VARIANTS: Record<FeedbackType, BadgeVariant> = {
  sugerencia: 'info',
  queja: 'danger',
  error: 'warning',
};

const STATUS_VARIANTS: Record<FeedbackStatus, BadgeVariant> = {
  nuevo: 'warning',
  en_revision: 'info',
  resuelto: 'success',
  descartado: 'neutral',
};

export function FeedbackManager() {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [friendAuthenticated, setFriendAuthenticated] = useState(false);
  const [friendEmail, setFriendEmail] = useState('');
  const [friendPassword, setFriendPassword] = useState('');
  const [friendAuthLoading, setFriendAuthLoading] = useState(false);
  const [friendAuthError, setFriendAuthError] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeedbackStatus | 'todos'>('nuevo');
  const [typeFilter, setTypeFilter] = useState<FeedbackType | 'todos'>('todos');
  const [selected, setSelected] = useState<FeedbackItem | null>(null);
  const [response, setResponse] = useState('');
  const [savingStatus, setSavingStatus] = useState<FeedbackStatus | null>(null);

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const supabase = createFriendClient();
      if (!supabase) {
        setFriendAuthError('Faltan las variables de conexión de Supabase de la app del amigo.');
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setFriendAuthenticated(false);
        return;
      }
      setFeedback(await listFeedback(supabase));
      setFriendAuthenticated(true);
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'No se pudieron cargar las quejas y sugerencias.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    if (!supabase) return;

    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (active && user?.email) setFriendEmail(user.email);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!friendAuthenticated) return;
    const supabase = createFriendClient();
    if (!supabase) return;

    const channel = supabase
      .channel('staff-feedback-inserts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_feedback' }, () => {
        void load(false);
        toast('Llegó un mensaje nuevo');
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          toast.error('No se pudo conectar el aviso en vivo. Puedes actualizar la lista manualmente.');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [friendAuthenticated, load]);

  const connectFriendAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFriendAuthLoading(true);
    setFriendAuthError('');
    const supabase = createFriendClient();
    if (!supabase) {
      setFriendAuthError('Faltan las variables de conexión de Supabase de la app del amigo.');
      setFriendAuthLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: friendEmail.trim(),
        password: friendPassword,
      });
      if (error) throw new Error('No se pudo iniciar sesión en la base de la app del amigo. Verifica tu cuenta y contraseña.');

      const items = await listFeedback(supabase);
      setFeedback(items);
      setFriendAuthenticated(true);
      setFriendPassword('');
      setLoadError('');
    } catch (error) {
      await supabase.auth.signOut();
      setFriendAuthenticated(false);
      setFriendAuthError(error instanceof Error ? error.message : 'No se pudo conectar con las quejas de la app del amigo.');
    } finally {
      setFriendAuthLoading(false);
      setLoading(false);
    }
  };

  const disconnectFriendAccount = async () => {
    const supabase = createFriendClient();
    if (supabase) await supabase.auth.signOut();
    setFriendAuthenticated(false);
    setFeedback([]);
    setLoadError('');
    setFriendAuthError('');
  };

  const counts = useMemo(() => ({
    nuevo: feedback.filter((item) => item.status === 'nuevo').length,
    en_revision: feedback.filter((item) => item.status === 'en_revision').length,
    resuelto: feedback.filter((item) => item.status === 'resuelto').length,
  }), [feedback]);

  const filtered = useMemo(
    () => feedback.filter((item) => (
      (statusFilter === 'todos' || item.status === statusFilter)
      && (typeFilter === 'todos' || item.type === typeFilter)
    )),
    [feedback, statusFilter, typeFilter],
  );

  const openFeedback = (item: FeedbackItem) => {
    setSelected(item);
    setResponse(item.response ?? '');
  };

  const changeStatus = async (status: FeedbackStatus) => {
    if (!selected) return;
    setSavingStatus(status);
    try {
      await resolveFeedback(createFriendClient(), selected.feedback_id, status, response);
      setFeedback((current) => current.map((item) => item.feedback_id === selected.feedback_id
        ? { ...item, status, response: response.trim().slice(0, MAX_RESPONSE_LENGTH) || null, handled_at: new Date().toISOString() }
        : item));
      toast.success(`Mensaje marcado como ${STATUS_LABELS[status].toLowerCase()}`);
      setSelected(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar el mensaje.');
    } finally {
      setSavingStatus(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gestión"
        title="Quejas y sugerencias"
        description="Lee y responde los comentarios enviados desde la app de tu amigo."
        actions={(
          friendAuthenticated ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Actualizar quejas y sugerencias">
                <RefreshCw className={loading ? 'animate-spin' : undefined} /> Actualizar
              </Button>
              <Button variant="outline" onClick={() => void disconnectFriendAccount()} aria-label="Desconectar la cuenta de la app del amigo">
                <LogOut /> Desconectar
              </Button>
            </div>
          ) : null
        )}
      />

      {!friendAuthenticated ? (
        <Card>
          <CardContent className="mx-auto max-w-lg space-y-4 p-6">
            <div>
              <h2 className="font-display text-lg font-bold">Conectar con la app de tu amigo</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Inicia sesión con la cuenta que tu amigo autorizó como moderador en su Supabase. Se consultan las quejas únicamente mediante las funciones protegidas de esa base.
              </p>
            </div>
            <form className="space-y-3" onSubmit={(event) => void connectFriendAccount(event)}>
              <Input
                type="email"
                autoComplete="username"
                required
                value={friendEmail}
                onChange={(event) => setFriendEmail(event.target.value)}
                placeholder="Correo autorizado"
                aria-label="Correo de la cuenta autorizada en la app del amigo"
              />
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={friendPassword}
                onChange={(event) => setFriendPassword(event.target.value)}
                placeholder="Contraseña"
                aria-label="Contraseña de la cuenta autorizada en la app del amigo"
              />
              {friendAuthError ? <p role="alert" className="text-sm text-rose-700">{friendAuthError}</p> : null}
              <Button type="submit" className="w-full" disabled={friendAuthLoading}>
                <KeyRound /> {friendAuthLoading ? 'Conectando…' : 'Conectar'}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground">
              La contraseña se envía solo al inicio de sesión de Supabase y no se guarda en el panel.
            </p>
          </CardContent>
        </Card>
      ) : (
      <>
      <section className="stagger grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StatCard label="Nuevos" value={loading ? '—' : counts.nuevo} icon={MessageSquareText} tone="amber" />
        <StatCard label="En revisión" value={loading ? '—' : counts.en_revision} icon={Clock3} tone="sky" />
        <StatCard label="Resueltos" value={loading ? '—' : counts.resuelto} icon={CheckCircle2} tone="emerald" />
      </section>

      {loadError ? <ErrorBanner message={loadError} /> : null}

      <Card>
        <div className="space-y-3 border-b p-4">
          <div className="flex flex-wrap gap-2" aria-label="Filtrar por estado">
            {STATUS_FILTERS.map((filter) => (
              <FilterChip key={filter.value} active={statusFilter === filter.value} onClick={() => setStatusFilter(filter.value)}>
                {filter.label}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Filtrar por tipo">
            {TYPE_FILTERS.map((filter) => (
              <FilterChip key={filter.value} active={typeFilter === filter.value} onClick={() => setTypeFilter(filter.value)}>
                {filter.label}
              </FilterChip>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3 p-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-48 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={loadError ? AlertCircle : Lightbulb}
            title={loadError ? 'No se pudieron mostrar los mensajes' : feedback.length ? 'Sin resultados' : 'Aún no hay mensajes'}
            description={loadError ? 'Revisa la configuración de Supabase y vuelve a intentarlo.' : feedback.length ? 'Cambia los filtros para ver otros mensajes.' : 'Cuando alguien envíe una queja o sugerencia desde la app, aparecerá aquí.'}
            action={loadError ? <Button variant="outline" onClick={() => void load()}>Reintentar</Button> : undefined}
          />
        ) : (
          <>
            <ul className="grid gap-3 p-4 lg:grid-cols-2">
              {filtered.map((item) => (
                <li key={item.feedback_id}>
                  <Card className="h-full overflow-hidden">
                    <CardContent className="flex h-full flex-col gap-3 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={TYPE_VARIANTS[item.type]}>{TYPE_LABELS[item.type]}</Badge>
                          <Badge variant={STATUS_VARIANTS[item.status]}>{STATUS_LABELS[item.status]}</Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">{timeAgo(item.created_at)}</span>
                      </div>
                      <div>
                        <h2 className="font-display text-lg font-bold">{item.subject}</h2>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{item.message}</p>
                      </div>
                      <div className="mt-auto space-y-2 border-t pt-3 text-xs text-muted-foreground">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-semibold text-foreground">{item.author_name || 'Usuario'}</span>
                          {item.app_version ? <span className="inline-flex items-center gap-1"><Smartphone className="h-3.5 w-3.5" /> App {item.app_version}</span> : null}
                        </p>
                        {item.contact_email ? (
                          <a className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline" href={`mailto:${item.contact_email}`}>
                            <Mail className="h-3.5 w-3.5" /> {item.contact_email}
                          </a>
                        ) : (
                          <p>No autorizó que le escriban</p>
                        )}
                        {item.response ? <p className="whitespace-pre-wrap break-words"><span className="font-semibold text-foreground">Respuesta:</span> {item.response}</p> : null}
                      </div>
                      <Button variant="outline" className="w-full" onClick={() => openFeedback(item)}>
                        <Send /> Responder / cambiar estado
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
            <p className="border-t px-4 py-3 text-xs text-muted-foreground">Mostrando {filtered.length} de {feedback.length} mensajes</p>
          </>
        )}
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && !savingStatus && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Responder y actualizar estado</DialogTitle>
            <DialogDescription>
              {selected ? `${TYPE_LABELS[selected.type]} · ${selected.subject}` : 'Escribe una respuesta para la persona.'}
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3">
              <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-muted/60 p-3 text-sm">{selected.message}</p>
              {selected.contact_email ? (
                <p className="text-sm">
                  Contacto autorizado:{' '}
                  <a className="font-medium text-primary hover:underline" href={`mailto:${selected.contact_email}`}>{selected.contact_email}</a>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">No autorizó que le escriban por correo.</p>
              )}
              <div className="space-y-2">
                <label htmlFor="feedback-response" className="text-sm font-medium">Respuesta para la app (opcional)</label>
                <Textarea
                  id="feedback-response"
                  rows={4}
                  maxLength={MAX_RESPONSE_LENGTH}
                  value={response}
                  onChange={(event) => setResponse(event.target.value)}
                  placeholder="Escribe una respuesta breve…"
                />
                <p className="text-right text-xs text-muted-foreground">{response.length}/{MAX_RESPONSE_LENGTH}</p>
              </div>
            </div>
          ) : null}
          <DialogFooter className="flex-wrap sm:justify-between">
            <Button variant="outline" onClick={() => void changeStatus('descartado')} disabled={savingStatus !== null}>
              {savingStatus === 'descartado' ? 'Guardando…' : 'Descartar'}
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void changeStatus('en_revision')} disabled={savingStatus !== null}>
                {savingStatus === 'en_revision' ? 'Guardando…' : 'Marcar en revisión'}
              </Button>
              <Button onClick={() => void changeStatus('resuelto')} disabled={savingStatus !== null}>
                {savingStatus === 'resuelto' ? 'Guardando…' : 'Resolver'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </>
      )}
    </div>
  );
}
