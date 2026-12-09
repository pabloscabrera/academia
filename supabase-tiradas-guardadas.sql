-- Una autoevaluación a medias se guarda TAMBIÉN en el servidor, no solo en el
-- navegador. Hasta ahora vivía solo en localStorage: si el aparato vaciaba su
-- almacenamiento, o abrías la app desde otro sitio (Safari frente al icono de
-- la pantalla de inicio, otro dispositivo), la tirada no existía y se perdían
-- las preguntas contestadas del examen.
--
-- Una fila por usuario, con la tirada entera en `datos` (los mismos ids y
-- respuestas que guarda el navegador). Se reemplaza entera en cada respuesta,
-- así que subirla dos veces o tres da el mismo resultado.
--
-- Idempotente: se puede ejecutar dos veces seguidas sin romper nada. Es solo
-- un alta: no toca ninguna tabla existente. Es privada por usuario (RLS).

create table if not exists public.tiradas_guardadas (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text,
  datos jsonb not null,
  actualizado_en timestamptz not null default now()
);

alter table public.tiradas_guardadas enable row level security;

drop policy if exists tiradas_guardadas_select on public.tiradas_guardadas;
drop policy if exists tiradas_guardadas_insert on public.tiradas_guardadas;
drop policy if exists tiradas_guardadas_update on public.tiradas_guardadas;
drop policy if exists tiradas_guardadas_delete on public.tiradas_guardadas;

create policy tiradas_guardadas_select on public.tiradas_guardadas
  for select to authenticated using (auth.uid() = user_id);
create policy tiradas_guardadas_insert on public.tiradas_guardadas
  for insert to authenticated with check (auth.uid() = user_id);
create policy tiradas_guardadas_update on public.tiradas_guardadas
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Sin la de borrado, un delete no falla: borra 0 filas en silencio.
create policy tiradas_guardadas_delete on public.tiradas_guardadas
  for delete to authenticated using (auth.uid() = user_id);

notify pgrst, 'reload schema';

-- Comprobación (pegar el resultado en el chat):
select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'tiradas_guardadas') as tabla_creada,
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'tiradas_guardadas') as politicas;
