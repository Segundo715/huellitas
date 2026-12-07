-- Ejecutar solo en el Supabase principal del panel Huellitas.
-- Guarda solicitudes de publicaciones compartidas usando la misma bandeja del equipo.

alter table public.shelter_adoption_requests
  add column if not exists shared_post_id uuid;

create index if not exists shelter_adoption_requests_shared_post_id_idx
  on public.shelter_adoption_requests (shared_post_id)
  where shared_post_id is not null;

create or replace function public.submit_shared_adoption_request(
  p_post_id uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_city text,
  p_housing text,
  p_message text,
  p_accepted boolean,
  p_website text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_phone text := trim(coalesce(p_phone, ''));
  v_city text := trim(coalesce(p_city, ''));
  v_message text := trim(coalesce(p_message, ''));
begin
  if coalesce(trim(p_website), '') <> '' then
    return;
  end if;

  if p_post_id is null then
    raise exception 'Esta publicación ya no está disponible.' using errcode = 'P0002';
  end if;
  if char_length(v_name) not between 2 and 120 then
    raise exception 'Escribe tu nombre completo.' using errcode = '22023';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Escribe un correo válido.' using errcode = '22023';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 8 or char_length(v_phone) > 30 then
    raise exception 'Escribe un teléfono de contacto válido.' using errcode = '22023';
  end if;
  if char_length(v_city) > 120 or char_length(v_message) not between 20 and 2000 then
    raise exception 'Revisa tu ciudad y cuéntanos un poco más sobre ti.' using errcode = '22023';
  end if;
  if coalesce(trim(p_housing), '') not in ('Departamento', 'Casa', 'Casa con patio', 'Otro') then
    raise exception 'Elige dónde vives.' using errcode = '22023';
  end if;
  if coalesce(p_accepted, false) is not true then
    raise exception 'Necesitamos tu confirmación para continuar.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.shelter_adoption_requests r
    where lower(r.email) = v_email
      and r.shared_post_id = p_post_id
      and r.stage not in ('Aprobada', 'Rechazada')
  ) then
    raise exception 'Ya recibimos tu solicitud para esta publicación. Te contactaremos pronto.' using errcode = '23505';
  end if;
  if (
    select count(*)
    from public.shelter_adoption_requests r
    where lower(r.email) = v_email
      and r.created_at > now() - interval '1 day'
  ) >= 3 then
    raise exception 'Ya enviaste varias solicitudes hoy. Espera nuestra llamada.' using errcode = '54000';
  end if;
  if (
    select count(*)
    from public.shelter_adoption_requests r
    where r.source = 'Web'
      and r.created_at > now() - interval '1 hour'
  ) >= 40 then
    raise exception 'Estamos recibiendo muchas solicitudes. Intenta en un rato.' using errcode = '54000';
  end if;

  insert into public.shelter_adoption_requests (
    applicant_name,
    email,
    phone,
    city,
    animal_id,
    animal_name,
    shared_post_id,
    stage,
    priority,
    source,
    housing,
    notes
  )
  values (
    v_name,
    v_email,
    v_phone,
    nullif(v_city, ''),
    null,
    'Publicación compartida',
    p_post_id,
    'Nueva',
    'Media',
    'Web',
    trim(p_housing),
    v_message
  );
end;
$$;

revoke all on function public.submit_shared_adoption_request(uuid, text, text, text, text, text, text, boolean, text) from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant execute on function public.submit_shared_adoption_request(uuid, text, text, text, text, text, text, boolean, text) to anon, authenticated;

notify pgrst, 'reload schema';
