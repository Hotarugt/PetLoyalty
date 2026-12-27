create table clientes (
  id bigint generated always as identity primary key,
  token uuid not null unique default gen_random_uuid(),
  name text not null,
  pet text not null,
  phone text not null,
  stamps int not null default 0 check (stamps between 0 and 9),
  "cardNumber" int not null default 1,
  historial jsonb not null default '[]'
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
returns table (id bigint, name text, pet text, stamps int, historial jsonb)
language sql security definer set search_path = public as
$$ select c.id, c.name, c.pet, c.stamps,
     coalesce((select jsonb_agg(e - 'empleado') from jsonb_array_elements(c.historial) e), '[]'::jsonb)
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
