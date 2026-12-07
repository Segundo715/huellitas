import type { SupabaseClient } from '@supabase/supabase-js';

export type FriendSosAlert = {
  id: string;
  status: string;
  description: string | null;
  image_url: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

export type FriendCitizenReport = {
  id: string;
  type: string;
  priority: string;
  status: string;
  created_at: string;
};

export type FriendAdoptionPost = {
  id: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
  like_count: number;
};

export type FriendFundraisingEvent = {
  id: string;
  title: string;
  event_date: string;
  fundraising_goal: number;
};

function fail(view: string, error: { message: string; code?: string }): never {
  if (error.code === '42501' || /row-level security/i.test(error.message)) {
    throw new Error('El proyecto compartido aún no permite la lectura pública de estos datos.');
  }
  if (error.code === '42P01' || error.code === 'PGRST205') {
    throw new Error(`Falta crear la vista compartida ${view}. Ejecuta supabase-friend-community-readonly.sql en el proyecto compartido.`);
  }
  throw new Error(`No se pudo cargar ${view}: ${error.message}`);
}

export async function listFriendSosAlerts(supabase: SupabaseClient): Promise<FriendSosAlert[]> {
  const { data, error } = await supabase
    .from('huellitas_shared_alerts')
    .select('id,status,description,image_url,latitude,longitude,created_at')
    .order('created_at', { ascending: false });

  if (error) fail('las alertas compartidas', error);
  return data as FriendSosAlert[];
}

export async function listFriendCitizenReports(supabase: SupabaseClient): Promise<FriendCitizenReport[]> {
  const { data, error } = await supabase
    .from('huellitas_shared_reports')
    .select('id,type,priority,status,created_at')
    .order('created_at', { ascending: false });

  if (error) fail('los reportes compartidos', error);
  return data as FriendCitizenReport[];
}

export async function listFriendAdoptionPosts(supabase: SupabaseClient): Promise<FriendAdoptionPost[]> {
  const { data, error } = await supabase
    .from('huellitas_shared_adoption_posts')
    .select('id,description,image_url,created_at,like_count')
    .order('created_at', { ascending: false });

  if (error) fail('las publicaciones de adopción compartidas', error);
  return data as FriendAdoptionPost[];
}

export async function getFriendAdoptionPost(supabase: SupabaseClient, id: string): Promise<FriendAdoptionPost | null> {
  const { data, error } = await supabase
    .from('huellitas_shared_adoption_posts')
    .select('id,description,image_url,created_at,like_count')
    .eq('id', id)
    .maybeSingle();

  if (error) fail('la publicación de adopción compartida', error);
  return data as FriendAdoptionPost | null;
}

export async function getFriendPendingAdoptionCount(supabase: SupabaseClient): Promise<number> {
  const { data, error } = await supabase
    .from('huellitas_shared_adoption_counts')
    .select('total')
    .ilike('status', 'pendiente')
    .maybeSingle();

  if (error) fail('las solicitudes de adopción compartidas', error);
  return Number(data?.total ?? 0);
}

export async function listFriendFundraisingEvents(supabase: SupabaseClient): Promise<FriendFundraisingEvent[]> {
  const { data, error } = await supabase
    .from('huellitas_shared_fundraising_events')
    .select('id,title,event_date,fundraising_goal')
    .order('event_date', { ascending: true });

  if (error) fail('los eventos solidarios compartidos', error);
  return data as FriendFundraisingEvent[];
}
