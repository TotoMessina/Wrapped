-- Etapa 4: links secretos, categorías colaborativas y plantillas.
-- Se ejecuta una sola vez, después de 0003_social.sql.

-- -------------------------------------------------------------------- Tablas

-- kind "view": deja ver la categoría. kind "template": solo su nombre y campos.
create table public.category_links (
  category_id uuid not null references public.categories (id) on delete cascade,
  kind text not null check (kind in ('view', 'template')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now(),
  primary key (category_id, kind)
);
alter table public.category_links enable row level security;

create table public.category_members (
  category_id uuid not null references public.categories (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (category_id, user_id)
);
create index category_members_user on public.category_members (user_id);
alter table public.category_members enable row level security;

-- ------------------------------------------------------- Funciones internas

-- La app manda el link en un encabezado y los permisos de abajo lo consultan.
create function private.share_token()
returns text language sql stable set search_path = ''
as $$
  select nullif(current_setting('request.headers', true), '')::json ->> 'x-share-token'
$$;

create function private.shared_category()
returns uuid language sql stable security definer set search_path = ''
as $$
  select category_id from public.category_links
  where kind = 'view' and token = private.share_token()
$$;

create function private.member_status(category uuid, member uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select status from public.category_members where category_id = category and user_id = member
$$;

create function private.owns_category(category uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.categories where id = category and owner_id = auth.uid()
  )
$$;

create function private.can_write(category uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.owns_category(category)
    or coalesce(private.member_status(category, auth.uid()) = 'accepted', false)
$$;

revoke execute on function
  private.share_token(), private.shared_category(), private.member_status(uuid, uuid),
  private.owns_category(uuid), private.can_write(uuid)
from public;
grant execute on function
  private.share_token(), private.shared_category(), private.member_status(uuid, uuid),
  private.owns_category(uuid), private.can_write(uuid)
to anon, authenticated;

-- --------------------------------------------------------- Permisos de links

create policy "Ver los links de mis categorias" on public.category_links
  for select to authenticated using (private.owns_category(category_id));
create policy "Crear links de mis categorias" on public.category_links
  for insert to authenticated with check (private.owns_category(category_id));
create policy "Anular links de mis categorias" on public.category_links
  for delete to authenticated using (private.owns_category(category_id));
revoke all on public.category_links from anon, authenticated;
grant select, insert (category_id, kind), delete on public.category_links to authenticated;

-- -------------------------------------------------- Permisos de colaboradores

create policy "Ver colaboradores" on public.category_members
  for select to anon, authenticated
  using (
    user_id = (select auth.uid())
    or private.owns_category(category_id)
    or (
      status = 'accepted'
      and exists (select 1 from public.categories c where c.id = category_id)
      and not private.is_blocked(user_id, (select auth.uid()))
    )
  );
create policy "Invitar a mis categorias" on public.category_members
  for insert to authenticated
  with check (
    private.owns_category(category_id)
    and user_id <> (select auth.uid())
    and not private.is_blocked(user_id, (select auth.uid()))
  );
create policy "Aceptar mi invitacion" on public.category_members
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and status = 'accepted');
create policy "Salir o quitar de mis categorias" on public.category_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or private.owns_category(category_id));
revoke all on public.category_members from anon, authenticated;
grant select on public.category_members to anon, authenticated;
grant insert (category_id, user_id), update (status), delete
  on public.category_members to authenticated;

-- ----------------------------------------- Quién ve y quién carga (reemplazos)

drop policy "Sin sesion se ven solo las categorias publicas" on public.categories;
create policy "Sin sesion se ve lo publico o con link" on public.categories
  for select to anon
  using (visibility = 'public' or id = (select private.shared_category()));

drop policy "Ver categorias publicas, propias y de amigos" on public.categories;
create policy "Ver categorias publicas, propias, de amigos, compartidas o con link"
  on public.categories for select to authenticated
  using (
    owner_id = (select auth.uid())
    or id = (select private.shared_category())
    or (
      (visibility = 'public'
        or (visibility = 'friends' and private.are_friends(owner_id, (select auth.uid())))
        or private.member_status(id, (select auth.uid())) is not null)
      and not private.is_blocked(owner_id, (select auth.uid()))
    )
  );

-- Entre bloqueados no se ven, salvo para el dueño, que necesita poder moderar.
drop policy "Ver resenas de categorias visibles" on public.reviews;
create policy "Ver resenas de categorias visibles" on public.reviews
  for select to anon, authenticated
  using (
    exists (select 1 from public.categories c where c.id = category_id)
    and (
      not private.is_blocked(author_id, (select auth.uid()))
      or private.owns_category(category_id)
    )
  );

drop policy "Cargar resenas en categorias propias" on public.reviews;
create policy "Cargar resenas donde soy dueno o colaboro" on public.reviews
  for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_write(category_id));

drop policy "Editar resenas propias" on public.reviews;
create policy "Editar resenas propias" on public.reviews
  for update to authenticated
  using (author_id = (select auth.uid()) and private.can_write(category_id))
  with check (author_id = (select auth.uid()) and private.can_write(category_id));

drop policy "Eliminar resenas propias" on public.reviews;
create policy "Eliminar resenas propias o de mis categorias" on public.reviews
  for delete to authenticated
  using (author_id = (select auth.uid()) or private.owns_category(category_id));

-- El link es solo para mirar: con él no se dan likes ni se comenta.
drop policy "Dar like a resenas visibles" on public.likes;
create policy "Dar like a resenas visibles" on public.likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.share_token()) is null
    and exists (select 1 from public.reviews r where r.id = review_id)
  );
drop policy "Comentar resenas visibles" on public.comments;
create policy "Comentar resenas visibles" on public.comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.share_token()) is null
    and exists (select 1 from public.reviews r where r.id = review_id)
  );

-- Al borrar una reseña ajena de mi categoría, también se borran sus fotos.
create policy "Borrar fotos de resenas en mis categorias" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'reviews'
    and exists (
      select 1 from public.reviews r
      where r.image_paths @> array[objects.name] and private.owns_category(r.category_id)
    )
  );

-- Bloquear también termina las colaboraciones entre ambos.
create or replace function private.unfollow_on_block()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  delete from public.category_members m using public.categories c
  where c.id = m.category_id
    and ((c.owner_id = new.blocker_id and m.user_id = new.blocked_id)
      or (c.owner_id = new.blocked_id and m.user_id = new.blocker_id));
  return new;
end;
$$;

-- ------------------------------------------------------------- Notificaciones

alter table public.notifications
  add column category_id uuid references public.categories (id) on delete cascade,
  drop constraint notifications_type_check,
  add constraint notifications_type_check
    check (type in ('follow', 'like', 'comment', 'invite', 'join'));
create index notifications_category on public.notifications (category_id);

create function private.notify_member()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  owner uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.notifications
    where category_id = old.category_id and type in ('invite', 'join')
      and old.user_id in (user_id, actor_id);
    return old;
  end if;
  select owner_id into owner from public.categories where id = new.category_id;
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, actor_id, type, category_id)
    values (new.user_id, owner, 'invite', new.category_id);
  elsif old.status = 'pending' and new.status = 'accepted' then
    insert into public.notifications (user_id, actor_id, type, category_id)
    values (owner, new.user_id, 'join', new.category_id);
  end if;
  return new;
end;
$$;
create trigger on_member after insert or update or delete on public.category_members
  for each row execute function private.notify_member();

-- -------------------------------------------------------------------- Vistas

create or replace view public.category_cards with (security_invoker = true) as
select c.id, c.owner_id, c.name, c.topic, c.color, c.visibility, c.fields, c.created_at,
       p.username, p.display_name, p.avatar_path,
       coalesce(s.review_count, 0)::int as review_count,
       s.average::float8 as average,
       private.member_status(c.id, auth.uid()) as my_status,
       private.can_write(c.id) as can_write,
       (select count(*) from public.category_members m
        where m.category_id = c.id and m.status = 'accepted')::int as member_count
from public.categories c
join public.profiles p on p.id = c.owner_id
left join lateral (
  select count(*) as review_count, avg(r.rating) as average
  from public.reviews r where r.category_id = c.id
) s on true;

create or replace view public.review_cards with (security_invoker = true) as
select r.id, r.category_id, r.author_id, r.title, r.rating::float8 as rating, r.reviewed_on,
       r.body, r.field_values, r.image_paths, r.created_at,
       c.name as category_name, c.color, c.visibility, c.fields, c.topic,
       p.username, p.display_name, p.avatar_path,
       (select count(*) from public.likes l where l.review_id = r.id)::int as like_count,
       (select count(*) from public.comments m where m.review_id = r.id)::int as comment_count,
       exists (
         select 1 from public.likes l where l.review_id = r.id and l.user_id = auth.uid()
       ) as liked,
       c.owner_id as category_owner_id
from public.reviews r
join public.categories c on c.id = r.category_id
join public.profiles p on p.id = r.author_id;

create or replace view public.notification_cards with (security_invoker = true) as
select n.id, n.type, n.review_id, n.created_at, n.read_at is null as unread,
       p.username, p.display_name, p.avatar_path,
       r.title as review_title, m.body as comment_body,
       n.category_id, c.name as category_name
from public.notifications n
join public.profiles p on p.id = n.actor_id
left join public.reviews r on r.id = n.review_id
left join public.comments m on m.id = n.comment_id
left join public.categories c on c.id = n.category_id;

create view public.member_cards with (security_invoker = true) as
select m.category_id, m.user_id, m.status, m.created_at,
       p.username, p.display_name, p.avatar_path
from public.category_members m
join public.profiles p on p.id = m.user_id;
revoke all on public.member_cards from anon, authenticated;
grant select on public.member_cards to anon, authenticated;

-- ---------------------------------------------------------------- Consultas

-- Categorías propias y en las que colabora, según lo que puede ver quien mira.
create function public.profile_categories(target uuid)
returns setof public.category_cards language sql stable set search_path = ''
as $$
  select c.* from public.category_cards c
  where c.owner_id = target
     or exists (
       select 1 from public.category_members m
       where m.category_id = c.id and m.user_id = target and m.status = 'accepted')
  order by c.created_at
$$;

create function public.shared_category()
returns setof public.category_cards language sql stable set search_path = ''
as $$
  select c.* from public.category_cards c where c.id = (select private.shared_category())
$$;

-- Lo único que revela un link de plantilla. Nunca incluye reseñas.
create function public.template_by_token(link text)
returns table (name text, color text, fields jsonb, username text)
language sql stable security definer set search_path = ''
as $$
  select c.name, c.color, c.fields, p.username
  from public.category_links l
  join public.categories c on c.id = l.category_id
  join public.profiles p on p.id = c.owner_id
  where l.token = link
$$;

-- Fotos de una categoría mía, o de todas si no se indica cuál.
create function public.my_category_photos(target uuid default null)
returns text[] language sql stable set search_path = ''
as $$
  select coalesce(array_agg(path), '{}')
  from public.reviews r
  join public.categories c on c.id = r.category_id
  cross join lateral unnest(r.image_paths) as path
  where c.owner_id = (select auth.uid()) and (target is null or c.id = target)
$$;

-- Los temas de "gente que sube cosas como vos" incluyen donde colaboro.
create or replace function public.feed(
  phase text, before_at timestamptz default null, before_id uuid default null, lim integer default 10
)
returns setof public.review_cards language sql stable set search_path = ''
as $$
  select v.* from public.review_cards v
  where v.author_id is distinct from (select auth.uid())
    and (before_at is null or (v.created_at, v.id) < (before_at, before_id))
    and case
      when phase = 'following' then exists (
        select 1 from public.follows f
        where f.follower_id = (select auth.uid()) and f.following_id = v.author_id)
      when phase in ('similar', 'others') then
        v.visibility = 'public'
        and not exists (
          select 1 from public.follows f
          where f.follower_id = (select auth.uid()) and f.following_id = v.author_id)
        and (phase = 'similar') = exists (
          select 1 from public.categories mine
          where mine.topic = v.topic
            and (mine.owner_id = (select auth.uid())
              or private.member_status(mine.id, (select auth.uid())) = 'accepted'))
      else false
    end
  order by v.created_at desc, v.id desc
  limit least(greatest(lim, 1), 30)
$$;

revoke execute on function
  public.profile_categories(uuid), public.shared_category(),
  public.template_by_token(text), public.my_category_photos(uuid)
from public, anon, authenticated;
grant execute on function
  public.profile_categories(uuid), public.shared_category(), public.template_by_token(text)
to anon, authenticated;
grant execute on function public.my_category_photos(uuid) to authenticated;
