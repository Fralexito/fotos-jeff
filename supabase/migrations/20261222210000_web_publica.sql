-- Unión web pública ↔ panel (aprobada por FADG el 2026-12-22, pendiente confirmar qué queda visible).
-- Ninguna tabla se abre a anon: la web solo llama funciones con lo mínimo.
--  · Catálogo: ya era público (policy "catalogo publico", activo = true).
--  · Mi pedido: solo con pedidos.codigo_web (aleatorio, ~8,5e11 combinaciones) → estado, ítems, saldo.
--  · Fotos: solo la Edge Function web-fotos (service_role) lee rutas y firma vistas por 10 min.
--  · Formularios: entran a oportunidades (origen 'web', con sede); anon no puede leerlas.

create extension if not exists pgcrypto with schema extensions;

-- 1) Código secreto por pedido -------------------------------------------------
create function privado.nuevo_codigo_web() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  abc constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; -- sin 0/O, 1/I/L
  b bytea := extensions.gen_random_bytes(8);
  s text := '';
begin
  for i in 0..7 loop
    s := s || substr(abc, (get_byte(b, i) % 31) + 1, 1);
  end loop;
  return 'FJ-' || substr(s, 1, 4) || '-' || substr(s, 5, 4);
end $$;
revoke execute on function privado.nuevo_codigo_web() from public, anon, authenticated;

alter table pedidos add column codigo_web text unique default privado.nuevo_codigo_web();
update pedidos set codigo_web = privado.nuevo_codigo_web() where codigo_web is null;
alter table pedidos alter column codigo_web set not null;

-- 2) Freno a quien prueba códigos al azar ---------------------------------------
create table privado.intentos_web (
  id bigint generated always as identity primary key,
  clave text not null,           -- ip o teléfono
  tipo text not null,            -- 'pedido' | 'fotos' | 'solicitud'
  ok boolean not null,
  creado_en timestamptz not null default now()
);
create index on privado.intentos_web (clave, tipo, creado_en);

create function privado.ip_web() returns text
language sql stable as $$
  select coalesce(nullif(trim(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1)), ''), 'sin-ip')
$$;

create function privado.frenar(p_clave text, p_tipo text, p_max int, p_minutos int) returns void
language plpgsql set search_path = public as $$
begin
  if (select count(*) from privado.intentos_web
      where clave = p_clave and tipo = p_tipo and not ok
        and creado_en > now() - make_interval(mins => p_minutos)) >= p_max then
    raise exception 'demasiados_intentos' using errcode = 'P0001';
  end if;
end $$;

-- 3) Mi pedido ------------------------------------------------------------------
create function public.web_pedido(p_codigo text) returns json
language plpgsql security definer set search_path = public as $$
declare
  c text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  ip text := privado.ip_web();
  r json;
begin
  perform privado.frenar(ip, 'pedido', 15, 15);
  if length(c) = 10 then c := 'FJ-' || substr(c, 3, 4) || '-' || substr(c, 7, 4); end if;
  select json_build_object(
    'codigo', p.codigo_web,
    'estado', p.estado,
    'sede', p.sede,
    'alumno', a.nombres || ' ' || left(a.apellidos, 1) || '.',
    'colegio', co.nombre,
    'grado', nullif(trim(coalesce(a.grado, '') || ' ' || coalesce(a.seccion, '')), ''),
    'campana', ca.nombre,
    'fecha_entrega', ca.fecha_entrega,
    'entregado_en', p.entregado_en,
    'total', p.total,
    'pagado', coalesce((select sum(monto) from pagos where pedido_id = p.id and estado = 'confirmado'), 0),
    'items', coalesce((select json_agg(json_build_object('nombre', pr.nombre, 'cantidad', i.cantidad))
                       from pedido_items i join productos pr on pr.id = i.producto_id where i.pedido_id = p.id), '[]'::json),
    'fotos', (select count(*) from fotos f where f.alumno_id = p.alumno_id and f.ruta_vista is not null and f.estado = 'aprobada')
  ) into r
  from pedidos p
  join alumnos a on a.id = p.alumno_id
  join campanas ca on ca.id = p.campana_id
  join colegios co on co.id = ca.colegio_id
  where p.codigo_web = c and p.estado <> 'anulado';
  insert into privado.intentos_web (clave, tipo, ok) values (ip, 'pedido', r is not null);
  return r;
end $$;
revoke execute on function public.web_pedido(text) from public;
grant execute on function public.web_pedido(text) to anon, authenticated;

-- 4) Fotos: rutas solo para la Edge Function (service_role) ---------------------
create function public.web_fotos_rutas(p_codigo text, p_ip text) returns json
language plpgsql security definer set search_path = public as $$
declare
  c text := upper(trim(coalesce(p_codigo, '')));
  pid uuid; aid uuid;
begin
  perform privado.frenar(coalesce(p_ip, 'sin-ip'), 'fotos', 15, 15);
  select id, alumno_id into pid, aid from pedidos where codigo_web = c and estado <> 'anulado';
  insert into privado.intentos_web (clave, tipo, ok) values (coalesce(p_ip, 'sin-ip'), 'fotos', pid is not null);
  if pid is null then return null; end if;
  return json_build_object('pedido', pid, 'fotos', coalesce((
    select json_agg(json_build_object('id', f.id, 'ruta', f.ruta_vista) order by f.es_principal desc, f.creado_en)
    from fotos f where f.alumno_id = aid and f.ruta_vista is not null and f.estado = 'aprobada'), '[]'::json));
end $$;
revoke execute on function public.web_fotos_rutas(text, text) from public, anon, authenticated;
grant execute on function public.web_fotos_rutas(text, text) to service_role;

-- 5) Elección de foto del padre -------------------------------------------------
create table pedido_elecciones (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos (id) on delete cascade,
  foto_id uuid not null references fotos (id) on delete cascade,
  tamano text check (char_length(tamano) <= 20),
  marco text check (char_length(marco) <= 20),
  creado_en timestamptz not null default now()
);
alter table pedido_elecciones enable row level security;
create policy "staff pedido_elecciones" on pedido_elecciones for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create function public.web_elegir_foto(p_codigo text, p_foto uuid, p_tamano text, p_marco text) returns boolean
language plpgsql security definer set search_path = public as $$
declare pid uuid; aid uuid;
begin
  perform privado.frenar(privado.ip_web(), 'pedido', 15, 15);
  select id, alumno_id into pid, aid from pedidos where codigo_web = upper(trim(p_codigo)) and estado <> 'anulado';
  if pid is null or not exists (select 1 from fotos where id = p_foto and alumno_id = aid) then
    insert into privado.intentos_web (clave, tipo, ok) values (privado.ip_web(), 'pedido', false);
    return false;
  end if;
  insert into pedido_elecciones (pedido_id, foto_id, tamano, marco) values (pid, p_foto, left(p_tamano, 20), left(p_marco, 20));
  return true;
end $$;
revoke execute on function public.web_elegir_foto(text, uuid, text, text) from public;
grant execute on function public.web_elegir_foto(text, uuid, text, text) to anon, authenticated;

-- 6) Formularios de la web → Clientes (oportunidades) -----------------------------
alter table oportunidades
  add column sede text references sedes (id),
  add column origen text not null default 'panel' check (origen in ('panel', 'web'));

create function public.web_solicitud(
  p_tipo text, p_nombre text, p_telefono text, p_sede text,
  p_colegio text default null, p_alumnos int default null, p_servicio text default null,
  p_fecha date default null, p_detalle text default null
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  ip text := privado.ip_web();
  tel text := left(regexp_replace(coalesce(p_telefono, ''), '[^0-9+]', '', 'g'), 15);
  v_tipo tipo_campana := case lower(coalesce(p_servicio, '')) when 'graduación' then 'graduacion' when 'graduacion' then 'graduacion'
                         when 'fotos carnet' then 'carnet' when 'carnet' then 'carnet' when 'otro' then 'otro' else 'promocion' end;
begin
  if p_tipo not in ('padre', 'colegio', 'reserva') or char_length(trim(coalesce(p_nombre, ''))) < 2
     or not exists (select 1 from sedes where id = p_sede) then
    raise exception 'datos_invalidos' using errcode = 'P0001';
  end if;
  -- máximo 6 solicitudes por IP cada hora y 300 al día en total
  if (select count(*) from privado.intentos_web where clave = ip and tipo = 'solicitud' and creado_en > now() - interval '1 hour') >= 6
     or (select count(*) from privado.intentos_web where tipo = 'solicitud' and creado_en > now() - interval '1 day') >= 300 then
    raise exception 'demasiados_intentos' using errcode = 'P0001';
  end if;
  insert into privado.intentos_web (clave, tipo, ok) values (ip, 'solicitud', true);
  insert into oportunidades (titulo, colegio_nombre, contacto_nombre, telefono, tipo, etapa, alumnos_estimados, proxima_accion, notas, sede, origen)
  values (
    left(case p_tipo when 'padre' then 'Pedido web · ' when 'reserva' then 'Reserva web · ' else 'Colegio web · ' end
         || coalesce(nullif(trim(p_colegio), ''), trim(p_nombre)), 120),
    left(nullif(trim(p_colegio), ''), 120), left(trim(p_nombre), 80), nullif(tel, ''), v_tipo, 'nuevo',
    case when p_alumnos between 1 and 2000 then p_alumnos end,
    coalesce(p_fecha, current_date),
    left(p_detalle, 1500), p_sede, 'web');
  return true;
end $$;
revoke execute on function public.web_solicitud(text, text, text, text, text, int, text, date, text) from public;
grant execute on function public.web_solicitud(text, text, text, text, text, int, text, date, text) to anon, authenticated;

revoke execute on function privado.ip_web() from public, anon, authenticated;
revoke execute on function privado.frenar(text, text, int, int) from public, anon, authenticated;
