-- Canciones compartidas de Laura. Se ejecuta una sola vez en el SQL Editor de Supabase.
-- ANTES de ejecutar, cambia los dos códigos de la sección 1 (mínimo 8 letras o números).

create table if not exists public.claves (
  id int primary key default 1 check (id = 1),
  grupo text not null check (length(grupo) >= 8 and grupo not like 'CAMBIA%'),
  admin text not null check (length(admin) >= 8 and admin not like 'CAMBIA%' and admin <> grupo)
);

create table if not exists public.canciones (
  id text primary key,
  titulo text not null check (length(titulo) between 1 and 120),
  datos jsonb not null check (length(datos::text) < 30000),
  actualizado timestamptz not null default now()
);

-- 1. CAMBIA AQUÍ LOS DOS CÓDIGOS
insert into public.claves (id, grupo, admin)
values (1, 'CAMBIA-GRUPO', 'CAMBIA-ADMIN')
on conflict (id) do update set grupo = excluded.grupo, admin = excluded.admin;

-- 2. Nadie toca las tablas directamente: todo pasa por las funciones, que piden el código
alter table public.claves enable row level security;
alter table public.canciones enable row level security;
revoke all on public.claves, public.canciones from anon, authenticated;

create or replace function public.rol(codigo text) returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  select case when codigo = c.admin then 'admin' when codigo = c.grupo then 'grupo' end into r from claves c;
  if r is null then
    perform pg_sleep(1); -- frena a quien pruebe códigos
    raise exception 'Código incorrecto';
  end if;
  return r;
end $$;

create or replace function public.listar(codigo text) returns setof public.canciones
language plpgsql security definer set search_path = public as $$
begin
  perform rol(codigo);
  return query select * from canciones order by titulo;
end $$;

create or replace function public.compartir(codigo text, p_id text, p_titulo text, p_datos jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r text := rol(codigo);
begin
  if exists (select 1 from canciones where id = p_id) then
    if r <> 'admin' then raise exception 'Esa canción ya está compartida. Solo el administrador puede cambiarla.'; end if;
  elsif (select count(*) from canciones) >= 1000 then
    raise exception 'Ya hay demasiadas canciones.';
  end if;
  insert into canciones (id, titulo, datos) values (p_id, p_titulo, p_datos)
  on conflict (id) do update set titulo = excluded.titulo, datos = excluded.datos, actualizado = now();
end $$;

create or replace function public.borrar(codigo text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if rol(codigo) <> 'admin' then raise exception 'Solo el administrador puede borrar.'; end if;
  delete from canciones where id = p_id;
end $$;

revoke execute on function public.rol(text), public.listar(text), public.compartir(text, text, text, jsonb), public.borrar(text, text) from public;
grant execute on function public.rol(text), public.listar(text), public.compartir(text, text, text, jsonb), public.borrar(text, text) to anon, authenticated;

-- 3. Comprobación: deben salir 3 filas en true
select 'tablas creadas' as revision, count(*) = 2 as listo from information_schema.tables where table_schema = 'public' and table_name in ('claves', 'canciones')
union all select 'funciones creadas', count(*) = 4 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('rol', 'listar', 'compartir', 'borrar')
union all select 'códigos guardados', count(*) = 1 from public.claves;
