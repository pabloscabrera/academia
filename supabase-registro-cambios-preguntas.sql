-- Registro automático de cambios en las preguntas (auditoría de fiabilidad).
-- Cada vez que cambia la respuesta correcta, las opciones o el enunciado de una
-- pregunta, se guarda una fila con el valor de antes y el de después. Así una
-- corrección (o un fallo) nunca es invisible y se puede deshacer sabiendo qué había.
-- Idempotente: se puede ejecutar varias veces.

create table if not exists preguntas_cambios (
  id bigserial primary key,
  pregunta_id uuid not null,
  curso text,
  tema text,
  campo text not null,            -- 'correcta' | 'opciones' | 'pregunta'
  antes jsonb,
  despues jsonb,
  cambiado_en timestamptz not null default now(),
  cambiado_por text default coalesce(auth.email(), current_user)
);

create index if not exists preguntas_cambios_pregunta_idx on preguntas_cambios (pregunta_id, cambiado_en desc);

-- Solo el administrador lee el registro; nadie escribe a mano (lo hace el trigger).
alter table preguntas_cambios enable row level security;
drop policy if exists preguntas_cambios_admin_select on preguntas_cambios;
create policy preguntas_cambios_admin_select on preguntas_cambios
  for select to authenticated
  using (auth.email() = 'pabloadmin@ruta-pir.local');

create or replace function registrar_cambio_pregunta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.correcta is distinct from old.correcta then
    insert into preguntas_cambios (pregunta_id, curso, tema, campo, antes, despues)
    values (old.id, old.curso, old.tema, 'correcta', to_jsonb(old.correcta), to_jsonb(new.correcta));
  end if;
  if new.opciones is distinct from old.opciones then
    insert into preguntas_cambios (pregunta_id, curso, tema, campo, antes, despues)
    values (old.id, old.curso, old.tema, 'opciones', old.opciones, new.opciones);
  end if;
  if new.pregunta is distinct from old.pregunta then
    insert into preguntas_cambios (pregunta_id, curso, tema, campo, antes, despues)
    values (old.id, old.curso, old.tema, 'pregunta', to_jsonb(old.pregunta), to_jsonb(new.pregunta));
  end if;
  return new;
end $$;

drop trigger if exists preguntas_registrar_cambio on preguntas;
create trigger preguntas_registrar_cambio
  after update on preguntas
  for each row execute function registrar_cambio_pregunta();
