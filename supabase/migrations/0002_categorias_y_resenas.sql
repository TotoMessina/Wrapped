-- Etapa 2: categorías, reseñas y sus fotos.
-- Se ejecuta una sola vez, después de 0001_perfiles.sql.

-- Funciones internas: este esquema no queda expuesto en la API.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- Base para "solo amigos". Seguir gente llega en la etapa 3: hasta entonces
-- nadie puede escribir acá y esas categorías solo las ve su dueño.
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;

create function private.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.follows where follower_id = a and following_id = b)
     and exists (select 1 from public.follows where follower_id = b and following_id = a);
$$;
revoke execute on function private.are_friends(uuid, uuid) from public;
grant execute on function private.are_friends(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- Categorías

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- Tema para encontrar gente parecida: uno sugerido o el nombre normalizado.
  topic text not null check (char_length(topic) between 1 and 60),
  color text not null check (color in
    ('tomato', 'violet', 'green', 'yellow', 'pink', 'orange', 'blue', 'lime')),
  visibility text not null default 'private'
    check (visibility in ('private', 'friends', 'public')),
  -- Campos propios: [{ id, name, type, options }]
  fields jsonb not null default '[]'
    check (jsonb_typeof(fields) = 'array' and pg_column_size(fields) <= 16000),
  created_at timestamptz not null default now()
);
create unique index categories_owner_name on public.categories (owner_id, lower(name));
alter table public.categories enable row level security;

create policy "Sin sesion se ven solo las categorias publicas"
  on public.categories for select to anon
  using (visibility = 'public');

create policy "Ver categorias publicas, propias y de amigos"
  on public.categories for select to authenticated
  using (
    visibility = 'public'
    or owner_id = (select auth.uid())
    or (visibility = 'friends' and private.are_friends(owner_id, (select auth.uid())))
  );

create policy "Crear categorias propias"
  on public.categories for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Editar categorias propias"
  on public.categories for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Eliminar categorias propias"
  on public.categories for delete to authenticated
  using (owner_id = (select auth.uid()));

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert (name, topic, color, visibility, fields),
      update (name, topic, color, visibility, fields),
      delete on public.categories to authenticated;

-- ------------------------------------------------------------------- Reseñas

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  rating numeric(2, 1) not null check (rating between 0.5 and 5 and rating * 2 = floor(rating * 2)),
  reviewed_on date not null check (reviewed_on >= date '1900-01-01'),
  body text not null default '' check (char_length(body) <= 2000),
  -- Valores de los campos propios: { id del campo: texto }
  field_values jsonb not null default '{}'
    check (jsonb_typeof(field_values) = 'object' and pg_column_size(field_values) <= 16000),
  -- Cada foto vive en la carpeta de quien la subió.
  image_paths text[] not null default '{}' check (
    cardinality(image_paths) <= 4
    and array_position(image_paths, null) is null
    and array_to_string(image_paths, ',') ~ ('^(' || author_id || '/[0-9a-f-]{36}\.jpg(,|$))*$')
  ),
  created_at timestamptz not null default now()
);
create index reviews_category on public.reviews (category_id, reviewed_on desc, created_at desc);
create index reviews_author on public.reviews (author_id, reviewed_on desc);
create index reviews_images on public.reviews using gin (image_paths);
alter table public.reviews enable row level security;

-- La privacidad es la de la categoría: la subconsulta aplica sus permisos.
create policy "Ver resenas de categorias visibles"
  on public.reviews for select to anon, authenticated
  using (exists (select 1 from public.categories c where c.id = category_id));

create policy "Cargar resenas en categorias propias"
  on public.reviews for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.categories c
      where c.id = category_id and c.owner_id = (select auth.uid())
    )
  );

create policy "Editar resenas propias"
  on public.reviews for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

create policy "Eliminar resenas propias"
  on public.reviews for delete to authenticated
  using (author_id = (select auth.uid()));

revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (category_id, title, rating, reviewed_on, body, field_values, image_paths),
      update (title, rating, reviewed_on, body, field_values, image_paths),
      delete on public.reviews to authenticated;

-- -------------------------------------------------------------------- Vistas
-- security_invoker: respetan los permisos de quien consulta.

create view public.category_cards with (security_invoker = true) as
select c.id, c.owner_id, c.name, c.topic, c.color, c.visibility, c.fields, c.created_at,
       p.username, p.display_name, p.avatar_path,
       coalesce(s.review_count, 0)::int as review_count,
       s.average::float8 as average
from public.categories c
join public.profiles p on p.id = c.owner_id
left join lateral (
  select count(*) as review_count, avg(r.rating) as average
  from public.reviews r where r.category_id = c.id
) s on true;

create view public.review_cards with (security_invoker = true) as
select r.id, r.category_id, r.author_id, r.title, r.rating::float8 as rating, r.reviewed_on,
       r.body, r.field_values, r.image_paths, r.created_at,
       c.name as category_name, c.color, c.visibility, c.fields, c.topic,
       p.username, p.display_name, p.avatar_path
from public.reviews r
join public.categories c on c.id = r.category_id
join public.profiles p on p.id = r.author_id;

revoke all on public.category_cards, public.review_cards from anon, authenticated;
grant select on public.category_cards, public.review_cards to anon, authenticated;

-- --------------------------------------------------------------------- Fotos
-- Bucket privado: se ven con links temporales y solo si se puede ver la reseña.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reviews', 'reviews', false, 1048576, array['image/jpeg']);

create policy "Ver fotos de resenas visibles"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'reviews'
    and exists (select 1 from public.reviews r where r.image_paths @> array[objects.name])
  );

create policy "Ver mis fotos de resenas"
  on storage.objects for select to authenticated
  using (bucket_id = 'reviews' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Subir mis fotos de resenas"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'reviews' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Borrar mis fotos de resenas"
  on storage.objects for delete to authenticated
  using (bucket_id = 'reviews' and (storage.foldername(name))[1] = (select auth.uid())::text);
