import type { SupabaseClient } from '@supabase/supabase-js';
import type { PublicAnimal } from '@/lib/data/public-adoption';

const SHARED_ANIMALS_COLUMNS =
  'id,name,type,breed,age_years,sex,weight_kg,status,photo_webp,public_description,size,energy,vaccinated,sterilized,good_with_kids,good_with_dogs,good_with_cats,created_at';

export async function listFriendAnimals(supabase: SupabaseClient, availableOnly = false): Promise<PublicAnimal[]> {
  const query = supabase
    .from('huellitas_shared_animals')
    .select(SHARED_ANIMALS_COLUMNS)
    .order('created_at', { ascending: false });
  const { data, error } = await (availableOnly ? query.eq('status', 'Disponible') : query);

  if (error) {
    if (error.code === '42501') {
      throw new Error('El proyecto compartido aún no permite la lectura pública de la vista segura.');
    }
    if (error.code === '42P01' || error.code === 'PGRST205') {
      throw new Error('Falta crear la vista segura en el proyecto compartido. Ejecuta supabase-friend-animals-readonly.sql allí.');
    }
    throw new Error(`No se pudieron cargar los animales compartidos: ${error.message}`);
  }

  return data as PublicAnimal[];
}
