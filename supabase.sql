create table clientes (
  id bigint generated always as identity primary key,
  token uuid not null unique default gen_random_uuid(),
  name text not null,
  pet text not null,
  phone text not null,
  stamps int not null default 0 check (stamps between 0 and 9),
  "cardNumber" int not null default 1,
  historial jsonb not null default '[]',
  mascotas jsonb not null default '[]'
);
create table personal (user_id uuid primary key references auth.users(id));
alter table clientes enable row level security;
alter table personal enable row level security;
create policy "ver mi permiso" on personal for select to authenticated
  using (user_id = auth.uid());
create policy "solo personal" on clientes for all to authenticated
  using (exists (select 1 from personal where user_id = auth.uid()))
  with check (exists (select 1 from personal where user_id = auth.uid()));
grant select, insert, update on clientes to authenticated;
grant select on personal to authenticated;

create function ver_tarjeta(t uuid)
returns table (id bigint, name text, pet text, stamps int, historial jsonb, mascotas jsonb)
language sql security definer set search_path = public as
$$ select c.id, c.name, c.pet, c.stamps,
     coalesce((select jsonb_agg(e - 'empleado') from jsonb_array_elements(c.historial) e), '[]'::jsonb),
     (select coalesce(jsonb_agg(m || jsonb_build_object('registros',
        coalesce((select jsonb_agg(r) from jsonb_array_elements(m -> 'registros') r
          where r ->> 'tipo' <> 'diagnostico'), '[]'::jsonb))), '[]'::jsonb)
      from jsonb_array_elements(c.mascotas) m)
   from clientes c where c.token = t $$;
grant execute on function ver_tarjeta(uuid) to anon, authenticated;

-- Registra fecha y empleado, y solo permite +1 sello o canje con 9.
create function registrar_movimiento() returns trigger language plpgsql as $$
begin
  new.token := old.token;
  new.historial := old.historial;
  new."cardNumber" := old."cardNumber";
  if new.stamps = old.stamps then return new; end if;
  if new.stamps = old.stamps + 1 then
    null;
  elsif old.stamps = 9 and new.stamps = 0 then
    new."cardNumber" := old."cardNumber" + 1;
  else
    raise exception 'Movimiento no permitido';
  end if;
  new.historial := old.historial || jsonb_build_object(
    'tipo', case when new.stamps = 0 then 'canje' else 'sello' end,
    'numero', old."cardNumber", 'sello', new.stamps,
    'fecha', now(), 'empleado', auth.jwt() ->> 'email');
  return new;
end $$;
create trigger movimientos before update on clientes
  for each row execute function registrar_movimiento();

-- Los clientes nuevos siempre empiezan en cero.
create function iniciar_cliente() returns trigger language plpgsql as $$
begin
  new.stamps := 0; new."cardNumber" := 1; new.historial := '[]';
  return new;
end $$;
create trigger inicio before insert on clientes
  for each row execute function iniciar_cliente();

-- El cliente, con su enlace, solo puede cambiar la foto de una mascota.
create function subir_foto(t uuid, indice int, foto text) returns void
language plpgsql security definer set search_path = public as $$
declare lista jsonb;
begin
  if foto not like 'data:image/jpeg;base64,%' or length(foto) > 150000 then
    raise exception 'Foto no válida';
  end if;
  select case when jsonb_array_length(c.mascotas) > 0 then c.mascotas
    else (select jsonb_agg(jsonb_build_object('nombre', trim(n))) from unnest(string_to_array(c.pet, ',')) n) end
    into lista from clientes c where c.token = t;
  if indice < 0 or lista is null or indice >= jsonb_array_length(lista) then
    raise exception 'Mascota no encontrada';
  end if;
  update clientes set mascotas = jsonb_set(lista, array[indice::text, 'foto'], to_jsonb(foto))
    where token = t;
end $$;
grant execute on function subir_foto(uuid, int, text) to anon, authenticated;
