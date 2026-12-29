-- Etapa 5: cálculos del Wrapped.
-- Se ejecuta una sola vez, después de 0004_compartir.sql.
-- Solo agrega consultas: siempre sobre las reseñas de quien pregunta y con sus
-- permisos (security invoker), así que nadie puede pedir el Wrapped de otro.

create index if not exists reviews_author_date on public.reviews (author_id, reviewed_on);

-- Cuántas reseñas propias hay por mes: [{ month: "2026-11", count: 4 }]
create function public.wrapped_months(target uuid default null)
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('month', m.month, 'count', m.total)
                            order by m.month desc), '[]')
  from (
    select to_char(r.reviewed_on, 'YYYY-MM') as month, count(*) as total
    from public.reviews r
    where r.author_id = (select auth.uid()) and (target is null or r.category_id = target)
    group by 1
  ) m
$$;

-- El período va de start_on a end_on (sin incluirlo); el anterior, de prev_on a start_on.
create function public.wrapped(
  prev_on date, start_on date, end_on date, target uuid default null
)
returns jsonb language sql stable set search_path = ''
as $$
  with mine as materialized (
    select r.id, r.title, r.rating, r.reviewed_on, r.created_at, r.image_paths[1] as photo,
           r.category_id, c.name as category, c.color, r.reviewed_on >= start_on as is_now
    from public.reviews r
    join public.categories c on c.id = r.category_id
    where r.author_id = (select auth.uid())
      and (target is null or r.category_id = target)
      and r.reviewed_on >= prev_on and r.reviewed_on < end_on
  ),
  cur as (select * from mine where is_now),
  -- Si algo se cargó varias veces, en el top aparece una sola: la mejor.
  best as (
    select distinct on (category_id, lower(title)) *
    from cur order by category_id, lower(title), rating desc, reviewed_on desc, created_at desc
  ),
  top as (
    select * from best order by rating desc, reviewed_on desc, created_at desc, id limit 5
  ),
  worst as (
    select * from cur order by rating, reviewed_on desc, created_at desc, id limit 1
  )
  select jsonb_build_object(
    'count', (select count(*) from cur),
    'average', (select avg(rating)::float8 from cur),
    'prev_count', (select count(*) from mine where not is_now),
    'prev_average', (select avg(rating)::float8 from mine where not is_now),
    'tiles', (select coalesce(jsonb_agg(jsonb_build_array(color, rating)
                order by reviewed_on, created_at, id), '[]') from cur),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('on', d.reviewed_on, 'count', d.total)
                order by d.reviewed_on), '[]')
             from (select reviewed_on, count(*) as total from cur group by 1) d),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object(
                'name', g.category, 'color', g.color, 'count', g.total)
                order by g.total desc, g.last_on desc, g.category), '[]')
             from (select category_id, category, color, count(*) as total,
                          max(reviewed_on) as last_on
                   from cur group by 1, 2, 3) g),
    'top', (select coalesce(jsonb_agg(jsonb_build_object(
                'title', title, 'rating', rating, 'category', category,
                'color', color, 'photo', photo)
                order by rating desc, reviewed_on desc, created_at desc, id), '[]') from top),
    'worst', (select jsonb_build_object(
                'title', title, 'rating', rating, 'category', category,
                'color', color, 'photo', photo) from worst)
  )
$$;

revoke execute on function
  public.wrapped_months(uuid), public.wrapped(date, date, date, uuid)
from public, anon, authenticated;
grant execute on function
  public.wrapped_months(uuid), public.wrapped(date, date, date, uuid)
to authenticated;
