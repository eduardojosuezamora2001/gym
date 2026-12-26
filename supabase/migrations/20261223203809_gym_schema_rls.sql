create schema gym_private;
create type public.gym_role as enum ('miembro','empleado','guarda','entrenador','administrador');
create type public.payment_method as enum ('efectivo','sinpe','tarjeta');

create table public.usuarios (
  id uuid primary key references auth.users(id) on delete restrict,
  correo text not null unique,
  nombre text not null check (length(trim(nombre)) between 1 and 150),
  rol public.gym_role not null default 'miembro',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.miembros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) between 1 and 100),
  apellido1 text not null check (length(trim(apellido1)) between 1 and 100),
  apellido2 text not null check (length(trim(apellido2)) between 1 and 100),
  telefono text not null check (length(trim(telefono)) between 7 and 30),
  correo text,
  codigo text not null unique check (codigo ~ '^[0-9]{6}$'),
  auth_id uuid unique references public.usuarios(id),
  created_at timestamptz not null default now()
);
create unique index miembros_correo_unique on public.miembros(lower(correo)) where correo is not null;
create index miembros_nombre_idx on public.miembros(nombre, apellido1, apellido2);

create table public.planes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(trim(titulo)) between 1 and 100),
  descripcion text not null default '',
  precio numeric(12,2) not null check (precio > 0),
  duracion_dias integer not null check (duracion_dias between 1 and 3650),
  cantidad_personas integer not null check (cantidad_personas between 1 and 100),
  imagen_url text,
  es_promocion boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.membresias (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.planes(id),
  plan_titulo text not null,
  inicio date not null,
  vence date not null check (vence > inicio),
  precio_cobrado numeric(12,2) not null check (precio_cobrado > 0),
  cantidad_personas integer not null check (cantidad_personas > 0),
  precedente_id uuid unique references public.membresias(id),
  request_id uuid not null unique,
  created_at timestamptz not null default now()
);
create index membresias_plan_idx on public.membresias(plan_id);
create table public.membresia_miembros (
  id uuid primary key default gen_random_uuid(),
  membresia_id uuid not null references public.membresias(id),
  miembro_id uuid not null references public.miembros(id),
  created_at timestamptz not null default now(),
  unique(membresia_id, miembro_id)
);
create index membresia_miembros_miembro_idx on public.membresia_miembros(miembro_id, membresia_id);
create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  membresia_id uuid not null unique references public.membresias(id),
  monto numeric(12,2) not null check (monto > 0),
  metodo public.payment_method not null,
  pagador_id uuid not null references public.miembros(id),
  registrado_por uuid not null references public.usuarios(id),
  fecha timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index pagos_pagador_idx on public.pagos(pagador_id);
create index pagos_registrado_idx on public.pagos(registrado_por);

create table public.entradas (
  id uuid primary key default gen_random_uuid(),
  miembro_id uuid not null references public.miembros(id),
  fecha_hora timestamptz not null default now(),
  permitida boolean not null,
  motivo text not null,
  verificado_por uuid not null references public.usuarios(id),
  created_at timestamptz not null default now()
);
create index entradas_miembro_fecha_idx on public.entradas(miembro_id,fecha_hora desc);
create index entradas_verificado_idx on public.entradas(verificado_por);
create table public.cierres (
  id uuid primary key default gen_random_uuid(),
  desde date not null,
  hasta date check (hasta is null or hasta >= desde),
  motivo text not null default '',
  registrado_por uuid not null references public.usuarios(id),
  created_at timestamptz not null default now()
);
create index cierres_desde_idx on public.cierres(desde);
create index cierres_registrado_idx on public.cierres(registrado_por);
create table public.congelamientos (
  id uuid primary key default gen_random_uuid(),
  membresia_id uuid not null references public.membresias(id),
  desde date not null,
  hasta date check (hasta is null or hasta >= desde),
  motivo text not null check (length(trim(motivo)) > 0),
  registrado_por uuid not null references public.usuarios(id),
  created_at timestamptz not null default now()
);
create unique index congelamiento_abierto_idx on public.congelamientos(membresia_id) where hasta is null;
create index congelamientos_membresia_idx on public.congelamientos(membresia_id);
create index congelamientos_registrado_idx on public.congelamientos(registrado_por);

create table public.notas_crm (
  id uuid primary key default gen_random_uuid(),
  miembro_id uuid not null references public.miembros(id),
  texto text not null check (length(trim(texto)) between 1 and 4000),
  autor_id uuid not null references public.usuarios(id),
  created_at timestamptz not null default now()
);
create index notas_miembro_idx on public.notas_crm(miembro_id,created_at desc);
create index notas_autor_idx on public.notas_crm(autor_id);

create table public.entrenadores (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid not null unique references public.usuarios(id),
  nombre text not null check (length(trim(nombre)) between 1 and 150),
  especialidad text not null default '',
  informacion text not null default '',
  foto_url text,
  created_at timestamptz not null default now()
);
create table public.planes_entrenador (
  id uuid primary key default gen_random_uuid(),
  entrenador_id uuid not null references public.entrenadores(id) on delete cascade,
  titulo text not null check (length(trim(titulo)) between 1 and 100),
  precio numeric(12,2) not null check (precio >= 0),
  created_at timestamptz not null default now()
);
create index planes_entrenador_idx on public.planes_entrenador(entrenador_id);
create table public.entrenador_clientes (
  id uuid primary key default gen_random_uuid(),
  entrenador_id uuid not null references public.entrenadores(id) on delete cascade,
  miembro_id uuid not null references public.miembros(id),
  created_at timestamptz not null default now(),
  unique(entrenador_id,miembro_id)
);
create index entrenador_clientes_miembro_idx on public.entrenador_clientes(miembro_id);
create table public.rutinas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(trim(titulo)) between 1 and 150),
  nivel text not null check (nivel in ('principiante','intermedio','avanzado')),
  duracion_min integer not null check (duracion_min between 1 and 600),
  miembro_id uuid not null references public.miembros(id),
  autor_id uuid not null references public.usuarios(id),
  created_at timestamptz not null default now()
);
create index rutinas_miembro_idx on public.rutinas(miembro_id);
create index rutinas_autor_idx on public.rutinas(autor_id);
create table public.ejercicios (
  id uuid primary key default gen_random_uuid(),
  rutina_id uuid not null references public.rutinas(id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 1 and 150),
  series integer not null check (series between 1 and 100),
  repeticiones integer not null check (repeticiones between 1 and 1000),
  video_url text check (video_url is null or video_url ~* '^https?://'),
  orden integer not null check (orden >= 0),
  created_at timestamptz not null default now(),
  unique(rutina_id,orden)
);
create table public.perfiles_fisicos (
  miembro_id uuid primary key references public.miembros(id),
  altura_cm numeric(5,2) not null check (altura_cm between 50 and 300),
  created_at timestamptz not null default now()
);
create table public.mediciones (
  id uuid primary key default gen_random_uuid(),
  miembro_id uuid not null references public.miembros(id),
  fecha date not null,
  peso_kg numeric(6,2) not null check (peso_kg between 10 and 500),
  created_at timestamptz not null default now(),
  unique(miembro_id,fecha)
);
create table public.horarios (
  id uuid primary key default gen_random_uuid(),
  dia integer not null unique check (dia between 0 and 6),
  apertura time,
  cierre time,
  cerrado boolean not null default false,
  created_at timestamptz not null default now(),
  check (cerrado or (apertura is not null and cierre is not null and cierre > apertura))
);
create table public.feriados (
  id uuid primary key default gen_random_uuid(),
  fecha date not null unique,
  descripcion text not null default '',
  apertura time,
  cierre time,
  cerrado boolean not null default false,
  created_at timestamptz not null default now(),
  check (cerrado or (apertura is not null and cierre is not null and cierre > apertura))
);

create function gym_private.today() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Costa_Rica')::date $$;
create function gym_private.role() returns public.gym_role language sql stable security definer set search_path = '' as
$$ select rol from public.usuarios where id = (select auth.uid()) and activo $$;
create function gym_private.staff() returns boolean language sql stable set search_path = '' as
$$ select coalesce(gym_private.role() in ('administrador','empleado','guarda'),false) $$;
create function gym_private.crm() returns boolean language sql stable set search_path = '' as
$$ select coalesce(gym_private.role() in ('administrador','empleado'),false) $$;
create function gym_private.own_member(p_member uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select (select gym_private.role()) is not null and exists (select 1 from public.miembros where id = p_member and auth_id = (select auth.uid())) $$;
create function gym_private.own_trainer(p_trainer uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select (select gym_private.role()) = 'entrenador' and exists (select 1 from public.entrenadores where id = p_trainer and auth_id = (select auth.uid())) $$;
create function gym_private.active_trainer(p_trainer uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.entrenadores e join public.usuarios u on u.id=e.auth_id where e.id=p_trainer and u.activo and u.rol='entrenador') $$;
create function gym_private.trains(p_member uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select (select gym_private.role()) = 'entrenador' and exists (select 1 from public.entrenador_clientes ec join public.entrenadores e on e.id=ec.entrenador_id where ec.miembro_id=p_member and e.auth_id=(select auth.uid())) $$;
create function gym_private.own_membership(p_membership uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.membresia_miembros mm where mm.membresia_id=p_membership and gym_private.own_member(mm.miembro_id)) $$;
create function gym_private.can_read_routine(p_routine uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.rutinas r where r.id=p_routine and (gym_private.own_member(r.miembro_id) or (gym_private.role() is not null and r.autor_id=(select auth.uid())))) $$;
create function gym_private.require_role(p_roles public.gym_role[]) returns void language plpgsql stable set search_path = '' as
$$ begin if gym_private.role() is null or not (gym_private.role()=any(p_roles)) then raise exception 'Permiso insuficiente' using errcode='42501'; end if; end $$;

do $$
declare t text;
begin
  foreach t in array array['usuarios','miembros','planes','membresias','membresia_miembros','pagos','entradas','cierres','congelamientos','notas_crm','entrenadores','planes_entrenador','entrenador_clientes','rutinas','ejercicios','perfiles_fisicos','mediciones','horarios','feriados'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
grant usage on schema gym_private to authenticated, anon;
revoke execute on all functions in schema gym_private from public, anon, authenticated;
grant execute on function gym_private.today(), gym_private.role(), gym_private.staff(), gym_private.crm(), gym_private.own_member(uuid), gym_private.own_trainer(uuid), gym_private.active_trainer(uuid), gym_private.trains(uuid), gym_private.own_membership(uuid), gym_private.can_read_routine(uuid), gym_private.require_role(public.gym_role[]) to authenticated;
grant execute on function gym_private.role() to anon;
grant select on public.planes,public.horarios,public.feriados,public.cierres to anon;

create policy usuarios_read on public.usuarios for select to authenticated using (id=(select auth.uid()) or (select gym_private.role())='administrador');
create policy miembros_read on public.miembros for select to authenticated using ((select gym_private.staff()) or gym_private.own_member(id) or gym_private.trains(id));
create policy planes_read on public.planes for select to anon,authenticated using (activo or (select gym_private.role())='administrador' or (select gym_private.staff()));
create policy planes_write on public.planes for all to authenticated using ((select gym_private.role())='administrador') with check ((select gym_private.role())='administrador');
grant insert,update on public.planes to authenticated;
create policy membresias_read on public.membresias for select to authenticated using ((select gym_private.staff()) or gym_private.own_membership(id));
create policy membresia_miembros_read on public.membresia_miembros for select to authenticated using ((select gym_private.staff()) or gym_private.own_member(miembro_id));
create policy pagos_read on public.pagos for select to authenticated using ((select gym_private.staff()) or gym_private.own_membership(membresia_id));
create policy entradas_read on public.entradas for select to authenticated using ((select gym_private.staff()) or gym_private.own_member(miembro_id));
create policy cierres_read on public.cierres for select to anon,authenticated using (true);
create policy congelamientos_read on public.congelamientos for select to authenticated using ((select gym_private.staff()) or gym_private.own_membership(membresia_id));
create policy notas_read on public.notas_crm for select to authenticated using ((select gym_private.crm()));
create policy notas_insert on public.notas_crm for insert to authenticated with check ((select gym_private.crm()) and autor_id=(select auth.uid()));
grant insert on public.notas_crm to authenticated;
create policy entrenador_read on public.entrenadores for select to authenticated using ((select gym_private.role()) is not null and (gym_private.active_trainer(id) or gym_private.own_trainer(id) or (select gym_private.role())='administrador'));
create policy entrenador_update on public.entrenadores for update to authenticated using (gym_private.own_trainer(id)) with check (gym_private.own_trainer(id));
grant update(nombre,especialidad,informacion,foto_url) on public.entrenadores to authenticated;
create policy entrenador_plan_read on public.planes_entrenador for select to authenticated using ((select gym_private.role()) is not null and (gym_private.active_trainer(entrenador_id) or gym_private.own_trainer(entrenador_id) or (select gym_private.role())='administrador'));
create policy entrenador_plan_write on public.planes_entrenador for all to authenticated using (gym_private.own_trainer(entrenador_id)) with check (gym_private.own_trainer(entrenador_id));
grant insert,update,delete on public.planes_entrenador to authenticated;
create policy entrenador_clientes_read on public.entrenador_clientes for select to authenticated using (gym_private.own_trainer(entrenador_id) or gym_private.own_member(miembro_id));
create policy entrenador_clientes_delete on public.entrenador_clientes for delete to authenticated using (gym_private.own_trainer(entrenador_id));
grant delete on public.entrenador_clientes to authenticated;
create policy rutinas_read on public.rutinas for select to authenticated using (gym_private.own_member(miembro_id) or ((select gym_private.role()) is not null and autor_id=(select auth.uid())));
create policy rutinas_delete on public.rutinas for delete to authenticated using ((select gym_private.role()) is not null and autor_id=(select auth.uid()));
grant delete on public.rutinas to authenticated;
create policy ejercicios_read on public.ejercicios for select to authenticated using (gym_private.can_read_routine(rutina_id));
create policy fisico_read on public.perfiles_fisicos for select to authenticated using (gym_private.own_member(miembro_id) or gym_private.trains(miembro_id));
create policy fisico_write on public.perfiles_fisicos for all to authenticated using (gym_private.own_member(miembro_id) and (select gym_private.role())='miembro') with check (gym_private.own_member(miembro_id) and (select gym_private.role())='miembro');
grant insert,update on public.perfiles_fisicos to authenticated;
create policy mediciones_read on public.mediciones for select to authenticated using (gym_private.own_member(miembro_id) or gym_private.trains(miembro_id));
create policy mediciones_write on public.mediciones for all to authenticated using (gym_private.own_member(miembro_id) and (select gym_private.role())='miembro') with check (gym_private.own_member(miembro_id) and (select gym_private.role())='miembro' and fecha <= gym_private.today());
grant insert,update on public.mediciones to authenticated;
create policy horarios_read on public.horarios for select to anon,authenticated using (true);
create policy horarios_write on public.horarios for all to authenticated using ((select gym_private.role())='administrador') with check ((select gym_private.role())='administrador');
grant insert,update,delete on public.horarios to authenticated;
create policy feriados_read on public.feriados for select to anon,authenticated using (true);
create policy feriados_write on public.feriados for all to authenticated using ((select gym_private.role())='administrador') with check ((select gym_private.role())='administrador');
grant insert,update,delete on public.feriados to authenticated;

insert into public.planes(titulo,descripcion,precio,duracion_dias,cantidad_personas,es_promocion) values
('Mensual','Acceso por 30 días',15000,30,1,false),
('Quincenal','Acceso por 15 días',10000,15,1,false),
('Semanal','Acceso por 7 días',7000,7,1,false),
('Diario','Acceso por un día',2500,1,1,false),
('Parejas','30 días para dos personas',28000,30,2,true),
('Grupo','30 días para cuatro personas',50000,30,4,true);
insert into public.horarios(dia,apertura,cierre,cerrado)
values (0,null,null,true),(1,'06:00','21:00',false),(2,'06:00','21:00',false),(3,'06:00','21:00',false),(4,'06:00','21:00',false),(5,'06:00','21:00',false),(6,'09:00','14:00',false);

