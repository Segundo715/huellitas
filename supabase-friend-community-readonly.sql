-- Ejecutar en el proyecto Supabase compartido, con autorización de su propietario.
-- Publica solo alertas SOS visibles/no sensibles, reportes sin datos de contacto,
-- publicaciones públicas de adopción con likes agregados, conteos de solicitudes
-- y eventos solidarios.

create or replace view public.huellitas_shared_alerts
with (security_barrier = true)
as
select
  id,
  sos_state::text as status,
  description,
  image_url,
  round(latitude::numeric, 2) as latitude,
  round(longitude::numeric, 2) as longitude,
  created_at
from public.posts
where type::text = 'SOS'
  and sos_state::text in ('OPEN', 'IN_PROGRESS')
  and is_sensitive is false
  and sensitive_by_staff is false
  and moderation_status = 'visible';

create or replace view public.huellitas_shared_reports
with (security_barrier = true)
as
select id, type, priority, status, created_at
from public.citizen_reports
where status in ('Pendiente', 'Aprobado');

create or replace view public.huellitas_shared_adoption_posts
with (security_barrier = true)
as
select
  p.id,
  p.description,
  p.image_url,
  p.created_at,
  count(l.post_id)::integer as like_count
from public.posts p
left join public.post_likes l on l.post_id = p.id
where p.type::text = 'ADOPTION'
  and p.moderation_status = 'visible'
  and p.is_sensitive is false
  and p.sensitive_by_staff is false
group by p.id, p.description, p.image_url, p.created_at;

create or replace view public.huellitas_shared_adoption_counts
with (security_barrier = true)
as
select status::text as status, count(*)::integer as total
from public.adoption_requests
group by status;

create or replace view public.huellitas_shared_fundraising_events
with (security_barrier = true)
as
select id, title, event_date, fundraising_goal
from public.events
where type = 'Fundraising'
  and fundraising_goal > 0
  and event_date >= current_date;

revoke all on public.huellitas_shared_alerts from public, anon, authenticated;
revoke all on public.huellitas_shared_reports from public, anon, authenticated;
revoke all on public.huellitas_shared_adoption_posts from public, anon, authenticated;
revoke all on public.huellitas_shared_adoption_counts from public, anon, authenticated;
revoke all on public.huellitas_shared_fundraising_events from public, anon, authenticated;

grant select on public.huellitas_shared_alerts to anon, authenticated;
grant select on public.huellitas_shared_reports to anon, authenticated;
grant select on public.huellitas_shared_adoption_posts to anon, authenticated;
grant select on public.huellitas_shared_adoption_counts to anon, authenticated;
grant select on public.huellitas_shared_fundraising_events to anon, authenticated;

notify pgrst, 'reload schema';
