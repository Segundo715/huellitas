-- Ejecutar en el proyecto Supabase que comparte los animales, con autorización de su propietario.
-- Publica solo perfiles adoptables y campos de presentación; excluye ubicación y notas internas.
-- No concede acceso directo a public.animals ni modifica sus políticas.

create or replace view public.huellitas_shared_animals
with (security_barrier = true)
as
select
  id,
  name,
  type,
  breed,
  age_years,
  sex,
  weight_kg,
  status,
  photo_webp,
  public_description,
  size,
  energy,
  vaccinated,
  sterilized,
  good_with_kids,
  good_with_dogs,
  good_with_cats,
  created_at
from public.animals
where status in ('Disponible', 'Reservado');

revoke all on public.huellitas_shared_animals from public, anon, authenticated;
grant select on public.huellitas_shared_animals to anon, authenticated;

notify pgrst, 'reload schema';
