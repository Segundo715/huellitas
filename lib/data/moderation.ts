import type { SupabaseClient } from '@supabase/supabase-js';

// Moderación de la comunidad de la app Android. Todo pasa por las funciones mod_* de la base
// (SECURITY DEFINER): ellas validan el rol en el servidor y dejan registro en moderation_log.
// El panel nunca lee posts, comments ni adoption_messages directamente.

export type ReportStatus = 'pendiente' | 'revisado' | 'descartado';
export type TargetType = 'post' | 'comment' | 'message';
export type ModAction = 'ocultar' | 'sensible' | 'descartar';

export type ModReport = {
  report_id: string;
  target_type: TargetType;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  report_count: number;
  created_at: string;
  preview: string | null;
  image_url: string | null;
  is_sensitive: boolean | null;
  target_hidden: boolean | null;
  author_id: string | null;
  author_name: string | null;
  post_id: string | null;
};

export type ChatMessage = {
  message_id: string;
  sender_id: string;
  sender_name: string | null;
  body: string;
  created_at: string;
  is_reported: boolean;
};

export const REASON_LABELS: Record<string, string> = {
  contenido_grafico: 'Contenido gráfico',
  insultos: 'Insultos',
  acoso: 'Acoso',
  spam: 'Spam',
  otro: 'Otro',
};

export const TARGET_LABELS: Record<TargetType, string> = {
  post: 'Publicación',
  comment: 'Comentario',
  message: 'Mensaje privado',
};

export const ACTION_COPY: Record<ModAction, { title: string; description: string; confirm: string }> = {
  ocultar: {
    title: 'Ocultar contenido',
    description: 'El contenido deja de verse en la app. Puedes restaurarlo después. Se cierran todas las denuncias pendientes de este contenido.',
    confirm: 'Ocultar',
  },
  sensible: {
    title: 'Marcar como sensible',
    description: 'La publicación sigue visible, pero la foto se muestra borrosa hasta que la persona decida verla.',
    confirm: 'Marcar como sensible',
  },
  descartar: {
    title: 'Descartar denuncia',
    description: 'El contenido se queda como está y las denuncias pendientes se cierran como descartadas.',
    confirm: 'Descartar',
  },
};

export const MAX_NOTE_LENGTH = 500;

type RpcError = { message: string; code?: string };

function fail(action: string, error: RpcError): never {
  if (error.code === '42501' || /sin permiso/i.test(error.message)) {
    throw new Error('Tu cuenta no tiene permiso de moderación. Se necesita el rol admin u operador.');
  }
  if (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message)) {
    throw new Error('Falta instalar la moderación en Supabase (moderacion.sql de la app).');
  }
  if (error.code === 'P0002') {
    throw new Error(error.message);
  }
  if (/fetch/i.test(error.message)) {
    throw new Error('No hay conexión con el servidor. Revisa tu internet.');
  }
  throw new Error(`No se pudo ${action}: ${error.message}`);
}

function requireClient(supabase: SupabaseClient | null): SupabaseClient {
  if (!supabase) {
    throw new Error('La moderación necesita la conexión real a Supabase; no funciona en modo demo.');
  }
  return supabase;
}

// Una sola consulta con todos los estados; los filtros se aplican en pantalla.
export async function listReports(supabase: SupabaseClient | null, limit = 300): Promise<ModReport[]> {
  const { data, error } = await requireClient(supabase).rpc('mod_list_reports', { p_status: 'todos', p_limit: limit });
  if (error) fail('cargar las denuncias', error);
  return (data ?? []) as ModReport[];
}

export async function resolveReport(supabase: SupabaseClient | null, reportId: string, action: ModAction, note: string): Promise<void> {
  const { error } = await requireClient(supabase).rpc('mod_resolve_report', {
    p_report: reportId,
    p_action: action,
    p_note: note.trim().slice(0, MAX_NOTE_LENGTH) || null,
  });
  if (error) fail('resolver la denuncia', error);
}

export async function restoreContent(supabase: SupabaseClient | null, type: TargetType, id: string, note: string): Promise<void> {
  const { error } = await requireClient(supabase).rpc('mod_restore', {
    p_type: type,
    p_id: id,
    p_note: note.trim().slice(0, MAX_NOTE_LENGTH) || null,
  });
  if (error) fail('restaurar el contenido', error);
}

// Abrir un chat reportado queda anotado en la bitácora de moderación.
export async function getChatContext(supabase: SupabaseClient | null, reportId: string): Promise<ChatMessage[]> {
  const { data, error } = await requireClient(supabase).rpc('mod_get_chat_context', { p_report: reportId });
  if (error) fail('abrir la conversación', error);
  return (data ?? []) as ChatMessage[];
}

// Solo se muestran fotos servidas por HTTPS; cualquier otro esquema se ignora.
export const safeImageUrl = (url: string | null) => (url && /^https:\/\//i.test(url) ? url : null);
