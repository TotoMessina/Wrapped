-- Etapa 3: seguir, bloquear, likes, comentarios, notificaciones y reportes.
-- Se ejecuta una sola vez, después de 0002_categorias_y_resenas.sql.

-- ------------------------------------------------------------------ Bloqueos

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked on public.blocks (blocked_id);
alter table public.blocks enable row level security;

create policy "Ver mis bloqueos" on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy "Bloquear" on public.blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy "Desbloquear" on public.blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

revoke all on public.blocks from anon, authenticated;
grant select, insert (blocked_id), delete on public.blocks to authenticated;

-- El bloqueo vale en los dos sentidos.
create function private.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke execute on function private.is_blocked(uuid, uuid) from public;
grant execute on function private.is_blocked(uuid, uuid) to anon, authenticated;

-- Solo informa los bloqueos propios.
create function private.has_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select a = auth.uid()
     and exists (select 1 from public.blocks where blocker_id = a and blocked_id = b);
$$;
revoke execute on function private.has_blocked(uuid, uuid) from public;
grant execute on function private.has_blocked(uuid, uuid) to anon, authenticated;

-- Al bloquear, ambos dejan de seguirse.
create function private.unfollow_on_block()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  return new;
end;
$$;
create trigger on_block after insert on public.blocks
  for each row execute function private.unfollow_on_block();

-- Las categorías (y con ellas reseñas y fotos) se ocultan entre bloqueados.
drop policy "Ver categorias publicas, propias y de amigos" on public.categories;
create policy "Ver categorias publicas, propias y de amigos"
  on public.categories for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (
      (visibility = 'public'
        or (visibility = 'friends' and private.are_friends(owner_id, (select auth.uid()))))
      and not private.is_blocked(owner_id, (select auth.uid()))
    )
  );

-- -------------------------------------------------------------------- Seguir

alter table public.follows alter column follower_id set default auth.uid();
create index follows_following on public.follows (following_id);

create policy "Ver quien sigue a quien" on public.follows for select to anon, authenticated
  using (true);
create policy "Seguir" on public.follows for insert to authenticated
  with check (
    follower_id = (select auth.uid())
    and not private.is_blocked(follower_id, following_id)
  );
create policy "Dejar de seguir" on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()));

grant select on public.follows to anon, authenticated;
grant insert (following_id), delete on public.follows to authenticated;

-- --------------------------------------------------------- Likes y comentarios

create table public.likes (
  review_id uuid not null references public.reviews (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index likes_user on public.likes (user_id);
alter table public.likes enable row level security;

create policy "Ver likes de resenas visibles" on public.likes for select to anon, authenticated
  using (
    exists (select 1 from public.reviews r where r.id = review_id)
    and not private.is_blocked(user_id, (select auth.uid()))
  );
create policy "Dar like a resenas visibles" on public.likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.reviews r where r.id = review_id)
  );
create policy "Quitar mi like" on public.likes for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.likes from anon, authenticated;
grant select on public.likes to anon, authenticated;
grant insert (review_id), delete on public.likes to authenticated;

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_review on public.comments (review_id, created_at);
create index comments_author on public.comments (author_id);
alter table public.comments enable row level security;

create policy "Ver comentarios de resenas visibles" on public.comments for select to anon, authenticated
  using (
    exists (select 1 from public.reviews r where r.id = review_id)
    and not private.is_blocked(author_id, (select auth.uid()))
  );
create policy "Comentar resenas visibles" on public.comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.reviews r where r.id = review_id)
  );
create policy "Eliminar comentarios propios o en mis resenas" on public.comments for delete to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.reviews r
      where r.id = review_id and r.author_id = (select auth.uid())
    )
  );

revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert (review_id, body), delete on public.comments to authenticated;

-- ------------------------------------------------------------- Notificaciones
-- Las crean estos triggers; la API solo permite leerlas.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('follow', 'like', 'comment')),
  review_id uuid references public.reviews (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on public.notifications (user_id, created_at desc);
create index notifications_actor on public.notifications (actor_id);
create index notifications_review on public.notifications (review_id);
create index notifications_comment on public.notifications (comment_id);
alter table public.notifications enable row level security;

create policy "Ver mis notificaciones" on public.notifications for select to authenticated
  using (
    user_id = (select auth.uid())
    and not private.is_blocked(actor_id, (select auth.uid()))
  );
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

create function private.notify_follow()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notifications
    where type = 'follow' and user_id = old.following_id and actor_id = old.follower_id;
    return old;
  end if;
  insert into public.notifications (user_id, actor_id, type)
  values (new.following_id, new.follower_id, 'follow');
  return new;
end;
$$;
create trigger on_follow after insert or delete on public.follows
  for each row execute function private.notify_follow();

create function private.notify_like()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.notifications
    where type = 'like' and review_id = old.review_id and actor_id = old.user_id;
    return old;
  end if;
  insert into public.notifications (user_id, actor_id, type, review_id)
  select r.author_id, new.user_id, 'like', r.id
  from public.reviews r where r.id = new.review_id and r.author_id <> new.user_id;
  return new;
end;
$$;
create trigger on_like after insert or delete on public.likes
  for each row execute function private.notify_like();

create function private.notify_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, actor_id, type, review_id, comment_id)
  select r.author_id, new.author_id, 'comment', r.id, new.id
  from public.reviews r where r.id = new.review_id and r.author_id <> new.author_id;
  return new;
end;
$$;
create trigger on_comment after insert on public.comments
  for each row execute function private.notify_comment();

create function public.unread_notifications()
returns integer language sql stable set search_path = ''
as $$ select count(*)::int from public.notifications where read_at is null $$;

create function public.mark_notifications_read()
returns void language sql security definer set search_path = ''
as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null
$$;

-- ------------------------------------------------------------------ Reportes
-- Se envían desde la app y se revisan en Supabase > Table Editor > reports.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'review', 'comment')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'harassment', 'sexual', 'violence', 'other')),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
alter table public.reports enable row level security;
create policy "Reportar" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
revoke all on public.reports from anon, authenticated;
grant insert (target_type, target_id, reason, note) on public.reports to authenticated;

-- -------------------------------------------------------------------- Vistas

create index reviews_recent on public.reviews (created_at desc, id desc);

create or replace view public.review_cards with (security_invoker = true) as
select r.id, r.category_id, r.author_id, r.title, r.rating::float8 as rating, r.reviewed_on,
       r.body, r.field_values, r.image_paths, r.created_at,
       c.name as category_name, c.color, c.visibility, c.fields, c.topic,
       p.username, p.display_name, p.avatar_path,
       (select count(*) from public.likes l where l.review_id = r.id)::int as like_count,
       (select count(*) from public.comments m where m.review_id = r.id)::int as comment_count,
       exists (
         select 1 from public.likes l where l.review_id = r.id and l.user_id = auth.uid()
       ) as liked
from public.reviews r
join public.categories c on c.id = r.category_id
join public.profiles p on p.id = r.author_id;

create view public.comment_cards with (security_invoker = true) as
select m.id, m.review_id, m.author_id, m.body, m.created_at,
       p.username, p.display_name, p.avatar_path
from public.comments m
join public.profiles p on p.id = m.author_id;

create view public.notification_cards with (security_invoker = true) as
select n.id, n.type, n.review_id, n.created_at, n.read_at is null as unread,
       p.username, p.display_name, p.avatar_path,
       r.title as review_title, m.body as comment_body
from public.notifications n
join public.profiles p on p.id = n.actor_id
left join public.reviews r on r.id = n.review_id
left join public.comments m on m.id = n.comment_id;

revoke all on public.comment_cards, public.notification_cards from anon, authenticated;
grant select on public.comment_cards to anon, authenticated;
grant select on public.notification_cards to authenticated;

-- ---------------------------------------------------------------- Consultas
-- Sin "security definer": aplican los permisos de quien consulta.

-- Muro por fases: following (gente que sigo), similar (mis mismos temas), others.
create function public.feed(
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
          where mine.owner_id = (select auth.uid()) and mine.topic = v.topic)
      else false
    end
  order by v.created_at desc, v.id desc
  limit least(greatest(lim, 1), 30)
$$;

create function public.profile_social(target uuid)
returns table (
  followers integer, following integer, reviews integer,
  i_follow boolean, follows_me boolean, i_blocked boolean
)
language sql stable set search_path = ''
as $$
  select
    (select count(*) from public.follows where following_id = target)::int,
    (select count(*) from public.follows where follower_id = target)::int,
    (select count(*) from public.reviews where author_id = target)::int,
    exists (select 1 from public.follows where follower_id = auth.uid() and following_id = target),
    exists (select 1 from public.follows where follower_id = target and following_id = auth.uid()),
    coalesce(private.has_blocked(auth.uid(), target), false)
$$;

create function public.follow_list(target uuid, kind text)
returns setof public.profiles language sql stable set search_path = ''
as $$
  select p.* from public.follows f
  join public.profiles p
    on p.id = case when kind = 'followers' then f.follower_id else f.following_id end
  where target = case when kind = 'followers' then f.following_id else f.follower_id end
    and not private.is_blocked(p.id, (select auth.uid()))
  order by f.created_at desc
  limit 200
$$;

create function public.search_profiles(q text)
returns setof public.profiles language sql stable set search_path = ''
as $$
  select p.* from public.profiles p
  where (strpos(p.username, lower(q)) > 0 or strpos(lower(p.display_name), lower(q)) > 0)
    and p.id is distinct from (select auth.uid())
    and not private.is_blocked(p.id, (select auth.uid()))
  order by p.username = lower(q) desc, strpos(p.username, lower(q)) = 1 desc, p.username
  limit 20
$$;

-- Categorías públicas con reseñas; sin texto, las más nuevas.
create function public.search_categories(q text)
returns setof public.category_cards language sql stable set search_path = ''
as $$
  select c.* from public.category_cards c
  where c.visibility = 'public' and c.review_count > 0
    and c.owner_id is distinct from (select auth.uid())
    and strpos(lower(c.name), lower(q)) > 0
  order by c.created_at desc
  limit 24
$$;

create function public.blocked_profiles()
returns setof public.profiles language sql stable set search_path = ''
as $$
  select p.* from public.blocks b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc
$$;

revoke execute on function
  public.unread_notifications(), public.mark_notifications_read(), public.blocked_profiles(),
  public.feed(text, timestamptz, uuid, integer), public.profile_social(uuid),
  public.follow_list(uuid, text), public.search_profiles(text), public.search_categories(text)
from public, anon, authenticated;
grant execute on function
  public.unread_notifications(), public.mark_notifications_read(), public.blocked_profiles()
to authenticated;
grant execute on function
  public.feed(text, timestamptz, uuid, integer), public.profile_social(uuid),
  public.follow_list(uuid, text), public.search_profiles(text), public.search_categories(text)
to anon, authenticated;
