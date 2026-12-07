'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Flag, Inbox, Loader2, MessageSquare, RefreshCw, RotateCcw, ShieldCheck, ShieldOff, User } from 'lucide-react';
import { toast } from 'sonner';
import { FilterChip, PageHeader, StatCard } from '@/components/page-header';
import { EmptyState, ErrorBanner } from '@/components/states';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  ACTION_COPY,
  MAX_NOTE_LENGTH,
  REASON_LABELS,
  TARGET_LABELS,
  getChatContext,
  listReports,
  resolveReport,
  restoreContent,
  safeImageUrl,
  type ChatMessage,
  type ModAction,
  type ModReport,
  type ReportStatus,
  type TargetType,
} from '@/lib/data/moderation';
import { timeAgo } from '@/lib/data/reports';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const STATUS_VIEWS: { value: ReportStatus | 'todos'; label: string }[] = [
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'revisado', label: 'Revisados' },
  { value: 'descartado', label: 'Descartados' },
  { value: 'todos', label: 'Todos' },
];

const TYPE_VIEWS: { value: TargetType | 'todos'; label: string }[] = [
  { value: 'todos', label: 'Todo' },
  { value: 'post', label: 'Publicaciones' },
  { value: 'comment', label: 'Comentarios' },
  { value: 'message', label: 'Mensajes' },
];

const statusVariant = (status: ReportStatus): BadgeVariant => (status === 'pendiente' ? 'warning' : status === 'revisado' ? 'success' : 'neutral');
const statusLabel = (status: ReportStatus) => (status === 'pendiente' ? 'Pendiente' : status === 'revisado' ? 'Revisado' : 'Descartado');

type PendingAction = { kind: 'resolve'; report: ModReport; action: ModAction } | { kind: 'restore'; report: ModReport };

function NoteDialog({ pending, onClose, onDone }: { pending: PendingAction | null; onClose: () => void; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (pending) setNote('');
  }, [pending]);

  if (!pending) return null;

  const copy =
    pending.kind === 'resolve'
      ? ACTION_COPY[pending.action]
      : { title: 'Restaurar contenido', description: 'El contenido vuelve a mostrarse en la app.', confirm: 'Restaurar' };
  const destructive = pending.kind === 'resolve' && pending.action === 'ocultar';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      if (pending.kind === 'resolve') {
        await resolveReport(supabase, pending.report.report_id, pending.action, note);
      } else {
        await restoreContent(supabase, pending.report.target_type, pending.report.target_id, note);
      }
      toast.success(pending.kind === 'resolve' ? 'Denuncia resuelta' : 'Contenido restaurado');
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo completar la acción.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <form id="mod-note-form" onSubmit={submit} className="space-y-2">
          <Label htmlFor="mod-note">Nota interna (opcional)</Label>
          <Textarea id="mod-note" rows={3} maxLength={MAX_NOTE_LENGTH} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Motivo de la decisión. Queda en la bitácora de moderación." />
          <p className="text-right text-xs text-muted-foreground">
            {note.length}/{MAX_NOTE_LENGTH}
          </p>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="mod-note-form" variant={destructive ? 'destructive' : 'default'} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : null} {copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChatDialog({ report, onClose }: { report: ModReport | null; onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    setMessages(null);
    setError(null);
    getChatContext(createClient(), report.report_id)
      .then((rows) => !cancelled && setMessages(rows))
      .catch((reason) => !cancelled && setError(reason instanceof Error ? reason.message : 'No se pudo abrir la conversación.'));
    return () => {
      cancelled = true;
    };
  }, [report]);

  if (!report) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Conversación reportada</DialogTitle>
          <DialogDescription>Solo se muestra el mensaje denunciado y su contexto cercano. Esta consulta queda registrada en la bitácora.</DialogDescription>
        </DialogHeader>
        {error ? <ErrorBanner message={error} /> : null}
        {!error && messages === null ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : null}
        {messages ? (
          <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {messages.map((message) => (
              <li key={message.message_id} className={cn('rounded-xl border p-3 text-sm', message.is_reported ? 'border-rose-300 bg-rose-50' : 'bg-card')}>
                <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{message.sender_name || 'Usuario'}</span>
                  <span>{timeAgo(message.created_at)}</span>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                {message.is_reported ? <p className="mt-1 text-xs font-semibold text-rose-700">Mensaje denunciado</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReportCard({ report, onResolve, onRestore, onOpenChat }: { report: ModReport; onResolve: (action: ModAction) => void; onRestore: () => void; onOpenChat: () => void }) {
  const [reveal, setReveal] = useState(false);
  const image = safeImageUrl(report.image_url);
  const pending = report.status === 'pendiente';

  return (
    <Card className={cn(pending && report.report_count >= 3 && 'border-rose-300')}>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">{TARGET_LABELS[report.target_type]}</Badge>
          <Badge variant="danger">{REASON_LABELS[report.reason] ?? 'Otro'}</Badge>
          <Badge variant={statusVariant(report.status)}>{statusLabel(report.status)}</Badge>
          {report.report_count > 1 ? <Badge variant="warning">{report.report_count} denuncias</Badge> : null}
          {report.target_hidden ? (
            <Badge variant="neutral">
              <EyeOff className="h-3 w-3" /> Oculto en la app
            </Badge>
          ) : null}
          <span className="ml-auto text-xs text-muted-foreground">{timeAgo(report.created_at)}</span>
        </div>

        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <User aria-hidden="true" className="h-3.5 w-3.5" />
          Autor: <span className="font-medium text-foreground">{report.author_name || 'Sin nombre'}</span>
        </p>

        {report.preview ? <p className="whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 text-sm">{report.preview}</p> : null}

        {image ? (
          <div className="relative overflow-hidden rounded-xl border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Foto de la publicación denunciada" referrerPolicy="no-referrer" loading="lazy" className={cn('max-h-64 w-full object-cover transition', !reveal && 'scale-105 blur-2xl')} />
            <Button type="button" size="sm" variant="secondary" className="absolute bottom-2 right-2" onClick={() => setReveal((value) => !value)}>
              {reveal ? <EyeOff /> : <Eye />} {reveal ? 'Ocultar foto' : 'Ver foto'}
            </Button>
          </div>
        ) : null}

        {report.details ? (
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold">Comentario de quien denunció:</span> <span className="whitespace-pre-wrap break-words">{report.details}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-1">
          {report.target_type === 'message' ? (
            <Button size="sm" variant="outline" onClick={onOpenChat}>
              <MessageSquare /> Ver conversación
            </Button>
          ) : null}
          {pending ? (
            <>
              <Button size="sm" variant="destructive" onClick={() => onResolve('ocultar')}>
                <ShieldOff /> Ocultar
              </Button>
              {report.target_type === 'post' && image ? (
                <Button size="sm" variant="outline" onClick={() => onResolve('sensible')}>
                  <EyeOff /> Marcar sensible
                </Button>
              ) : null}
              <Button size="sm" variant="outline" onClick={() => onResolve('descartar')}>
                <ShieldCheck /> Descartar
              </Button>
            </>
          ) : null}
          {report.target_hidden ? (
            <Button size="sm" variant="secondary" onClick={onRestore}>
              <RotateCcw /> Restaurar
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function SupportManager() {
  const [reports, setReports] = useState<ModReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statusView, setStatusView] = useState<ReportStatus | 'todos'>('pendiente');
  const [typeView, setTypeView] = useState<TargetType | 'todos'>('todos');
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [chatReport, setChatReport] = useState<ModReport | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setReports(await listReports(createClient()));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudieron cargar las denuncias.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Aviso en vivo de denuncias nuevas. El evento solo avisa; los datos se piden de nuevo a mod_list_reports.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel('soporte-denuncias')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'content_reports' }, () => {
        toast('Llegó una denuncia nueva');
        void load();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const counts = useMemo(() => {
    const list = reports ?? [];
    return {
      pendiente: list.filter((report) => report.status === 'pendiente').length,
      revisado: list.filter((report) => report.status === 'revisado').length,
      descartado: list.filter((report) => report.status === 'descartado').length,
      ocultos: list.filter((report) => report.target_hidden).length,
    };
  }, [reports]);

  const visible = useMemo(
    () => (reports ?? []).filter((report) => (statusView === 'todos' || report.status === statusView) && (typeView === 'todos' || report.target_type === typeView)),
    [reports, statusView, typeView],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Soporte"
        title="Denuncias de la comunidad"
        description="Revisa lo que reportan las personas en la app: oculta, marca como sensible, descarta o restaura contenido. Cada acción queda en la bitácora."
        actions={
          <Button variant="outline" onClick={() => void load()} disabled={refreshing}>
            {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />} Actualizar
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pendientes" value={counts.pendiente} icon={Flag} tone="amber" hint="Por revisar" />
        <StatCard label="Revisados" value={counts.revisado} icon={ShieldCheck} tone="emerald" hint="Con acción aplicada" />
        <StatCard label="Ocultos en la app" value={counts.ocultos} icon={EyeOff} tone="rose" hint="Se pueden restaurar" />
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_VIEWS.map((view) => (
          <FilterChip key={view.value} active={statusView === view.value} onClick={() => setStatusView(view.value)}>
            {view.label}
            {view.value !== 'todos' ? ` (${counts[view.value]})` : ''}
          </FilterChip>
        ))}
        <span aria-hidden="true" className="mx-1 hidden w-px bg-border sm:block" />
        {TYPE_VIEWS.map((view) => (
          <FilterChip key={view.value} active={typeView === view.value} onClick={() => setTypeView(view.value)}>
            {view.label}
          </FilterChip>
        ))}
      </div>

      {error ? <ErrorBanner message={error} /> : null}

      {reports === null && !error ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : null}

      {reports !== null && visible.length === 0 ? (
        <Card>
          <EmptyState icon={Inbox} title="Sin denuncias aquí" description="Cuando alguien reporte contenido en la app, aparecerá en esta lista al instante." />
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map((report) => (
          <ReportCard
            key={report.report_id}
            report={report}
            onResolve={(action) => setPending({ kind: 'resolve', report, action })}
            onRestore={() => setPending({ kind: 'restore', report })}
            onOpenChat={() => setChatReport(report)}
          />
        ))}
      </div>

      <NoteDialog
        pending={pending}
        onClose={() => setPending(null)}
        onDone={() => {
          setPending(null);
          void load();
        }}
      />
      <ChatDialog report={chatReport} onClose={() => setChatReport(null)} />
    </div>
  );
}
