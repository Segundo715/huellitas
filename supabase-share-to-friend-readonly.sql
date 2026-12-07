-- Ejecutar solo en el Supabase principal de este panel.
-- Publica datos limitados de solo lectura para que otra app los consulte.

create or replace view public.huellitas_panel_available_animals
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
where status = 'Disponible';

create or replace view public.huellitas_panel_upcoming_events
with (security_barrier = true)
as
select
  id,
  title,
  type,
  event_date,
  start_time,
  end_time,
  fundraising_goal
from public.events
where event_date >= current_date;

revoke all on public.huellitas_panel_available_animals from public, anon, authenticated;
revoke all on public.huellitas_panel_upcoming_events from public, anon, authenticated;

grant select on public.huellitas_panel_available_animals to anon, authenticated;
grant select on public.huellitas_panel_upcoming_events to anon, authenticated;

notify pgrst, 'reload schema';
