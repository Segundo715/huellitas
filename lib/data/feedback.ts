import type { SupabaseClient } from '@supabase/supabase-js';

export type FeedbackType = 'sugerencia' | 'queja' | 'error';
export type FeedbackStatus = 'nuevo' | 'en_revision' | 'resuelto' | 'descartado';

export type FeedbackItem = {
  feedback_id: string;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
  response: string | null;
  allow_contact: boolean;
  contact_email: string | null;
  app_version: string | null;
  author_id: string;
  author_name: string | null;
  created_at: string;
  handled_by: string | null;
  handled_at: string | null;
};

export const TYPE_LABELS: Record<FeedbackType, string> = {
  sugerencia: 'Sugerencia',
  queja: 'Queja',
  error: 'Error de la app',
};

export const STATUS_LABELS: Record<FeedbackStatus, string> = {
  nuevo: 'Nuevo',
  en_revision: 'En revisión',
  resuelto: 'Resuelto',
  descartado: 'Descartado',
};

export const MAX_RESPONSE_LENGTH = 500;

function requireClient(supabase: SupabaseClient | null): SupabaseClient {
  if (!supabase) throw new Error('No hay conexión con Supabase. Revisa la configuración del panel.');
  return supabase;
}

function fail(action: string, error: { message: string; code?: string }): never {
  if (error.code === '42501' || /row-level security|permission denied/i.test(error.message)) {
    throw new Error(`No tienes permiso para ${action}.`);
  }
  if (
    error.code === 'PGRST202'
    || error.code === 'PGRST203'
    || /staff_(list|resolve)_feedback|could not find the function/i.test(error.message)
  ) {
    throw new Error('Falta correr quejas_sugerencias.sql en Supabase.');
  }
  if (/fetch/i.test(error.message)) {
    throw new Error('No hay conexión con Supabase. Revisa tu internet.');
  }
  throw new Error(`No se pudo ${action}: ${error.message}`);
}

export async function listFeedback(supabase: SupabaseClient | null, limit = 300): Promise<FeedbackItem[]> {
  const safeLimit = Number.isFinite(limit) ? Math.min(300, Math.max(1, Math.floor(limit))) : 300;
  const { data, error } = await requireClient(supabase).rpc('staff_list_feedback', {
    p_status: 'todos',
    p_limit: safeLimit,
  });
  if (error) fail('cargar las quejas y sugerencias', error);
  return (data ?? []) as FeedbackItem[];
}

export async function resolveFeedback(
  supabase: SupabaseClient | null,
  id: string,
  status: FeedbackStatus,
  response: string,
): Promise<void> {
  const { error } = await requireClient(supabase).rpc('staff_resolve_feedback', {
    p_id: id,
    p_status: status,
    p_response: response.trim().slice(0, MAX_RESPONSE_LENGTH) || null,
  });
  if (error) fail('actualizar el mensaje', error);
}
