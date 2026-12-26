-- Periods use half-open local dates: a membership expires at the start of its end date.
create function gym_private.period(p_id uuid)
returns table(inicio date, vence date) language plpgsql stable security definer set search_path = '' as $$
declare m public.membresias%rowtype; pause daterange; pause_start date; pause_end date;
begin
  select * into strict m from public.membresias where id=p_id;
  inicio := m.inicio;
  if m.precedente_id is not null then
    select greatest(m.inicio,p.vence) into inicio from gym_private.period(m.precedente_id) p;
  end if;
  vence := inicio + (m.vence-m.inicio);
  for pause in
    select unnest(range_agg(daterange(d, e, '[)'))) from (
      select c.desde d, least(coalesce(c.hasta,gym_private.today()),gym_private.today()) e
      from public.cierres c where c.desde <= gym_private.today()
      union all
      select f.desde, least(coalesce(f.hasta,gym_private.today()),gym_private.today())
      from public.congelamientos f where f.membresia_id=p_id and f.desde <= gym_private.today()
    ) pauses where e>d
  loop
    pause_start := greatest(lower(pause),inicio);
    pause_end := upper(pause);
    if pause_start < vence and pause_end > pause_start then
      vence := vence + (pause_end-pause_start);
    end if;
  end loop;
  return next;
end $$;

create function gym_private.membership_status(p_id uuid)
returns table(inicio date, vence date, estado text, dias_restantes integer)
language plpgsql stable security definer set search_path = '' as $$
declare p record; d date:=gym_private.today();
begin
  if not (gym_private.staff() or gym_private.own_membership(p_id)) then
    raise exception 'Permiso insuficiente' using errcode='42501';
  end if;
  select * into p from gym_private.period(p_id);
  inicio:=p.inicio; vence:=p.vence;
  dias_restantes:=greatest(0,vence-greatest(d,inicio));
  estado:=case when d<inicio then 'pendiente'
    when d>=vence then 'vencida'
    when exists(select 1 from public.congelamientos f where f.membresia_id=p_id and f.desde<=d and (f.hasta is null or f.hasta>d))
      or exists(select 1 from public.cierres c where c.desde<=d and (c.hasta is null or c.hasta>d)) then 'congelada'
    when vence-d<=5 then 'por_vencer' else 'activa' end;
  return next;
end $$;
-- Used by staff and self only; trainer client IDs never grant financial access.
create function gym_private.current_membership(p_member uuid)
returns uuid language sql stable security definer set search_path='' as $$
  select m.id from public.membresia_miembros mm
  join public.membresias m on m.id=mm.membresia_id
  cross join lateral gym_private.period(m.id) p
  where mm.miembro_id=p_member and (gym_private.staff() or gym_private.own_member(p_member))
  order by (p.inicio<=gym_private.today()) desc,
    case when p.inicio<=gym_private.today() then p.inicio end desc nulls last,
    p.inicio asc, m.created_at desc limit 1
$$;
create view public.v_membresias with (security_invoker=true) as
select m.id,m.plan_id,m.plan_titulo,m.precio_cobrado,m.cantidad_personas,m.precedente_id,m.created_at,
  s.inicio,s.vence,s.estado,s.dias_restantes
from public.membresias m cross join lateral gym_private.membership_status(m.id) s;
create view public.v_miembros with (security_invoker=true) as
select m.*, concat_ws(' ',m.nombre,m.apellido1,m.apellido2) nombre_completo,
  concat_ws(' ',m.nombre,m.apellido1,m.apellido2,m.codigo,m.correo,m.telefono) busqueda,
  v.id membresia_id,v.plan_titulo,v.vence,coalesce(v.estado,'sin_membresia') estado,v.dias_restantes
from public.miembros m
left join public.v_membresias v on v.id=gym_private.current_membership(m.id);
revoke all on public.v_membresias,public.v_miembros from public,anon,authenticated;
grant select on public.v_membresias,public.v_miembros to authenticated;

create function gym_private.register_member(p_nombre text,p_apellido1 text,p_apellido2 text,p_telefono text,p_correo text)
returns public.miembros language plpgsql security definer set search_path='' as $$
declare m public.miembros; c text;
begin
  perform gym_private.require_role(array['administrador','empleado','guarda']::public.gym_role[]);
  for attempt in 1..50 loop
    c:=lpad(floor(random()*1000000)::int::text,6,'0');
    insert into public.miembros(nombre,apellido1,apellido2,telefono,correo,codigo)
      values(trim(p_nombre),trim(p_apellido1),trim(p_apellido2),trim(p_telefono),nullif(lower(trim(p_correo)),''),c)
      on conflict(codigo) do nothing returning * into m;
    if found then return m; end if;
  end loop;
  raise exception 'No fue posible generar un código; reintente';
end $$;

create function gym_private.charge(p_plan uuid,p_members uuid[],p_payer uuid,p_method public.payment_method,p_request uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare pl public.planes; existing uuid; m_id uuid; prev uuid; last_id uuid; member uuid; d date:=gym_private.today(); starts date:=d; last_period record;
begin
  perform gym_private.require_role(array['administrador','empleado','guarda']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162342);
  select id into existing from public.membresias where request_id=p_request;
  if found then
    if not exists(select 1 from public.membresias m join public.pagos p on p.membresia_id=m.id where m.id=existing and m.plan_id=p_plan and p.pagador_id=p_payer and p.metodo=p_method and p.registrado_por=auth.uid()
      and array(select mm.miembro_id from public.membresia_miembros mm where mm.membresia_id=m.id order by mm.miembro_id)=array(select unnest(p_members) order by 1)) then
      raise exception 'La solicitud ya fue utilizada con otros datos';
    end if;
    return existing;
  end if;
  select * into pl from public.planes where id=p_plan and activo for share;
  if not found then raise exception 'Plan no disponible'; end if;
  if cardinality(p_members) is distinct from pl.cantidad_personas or
     (select count(distinct u) from unnest(p_members) u)<>pl.cantidad_personas or
     not coalesce(p_payer=any(p_members),false) or
     (select count(*) from public.miembros where id=any(p_members))<>pl.cantidad_personas then
     raise exception 'Seleccione las personas requeridas y un pagador del grupo';
  end if;
  foreach member in array p_members loop
    select m.id into last_id from public.membresias m join public.membresia_miembros mm on mm.membresia_id=m.id
    where mm.miembro_id=member order by m.created_at desc,m.id desc limit 1;
    if last_id is not null then
      select * into last_period from gym_private.period(last_id);
      if last_period.vence>d then
        if prev is not null and prev<>last_id then raise exception 'Los miembros tienen membresías vigentes diferentes'; end if;
        prev:=last_id; starts:=last_period.vence;
      end if;
    end if;
  end loop;
  if prev is not null and array(select miembro_id from public.membresia_miembros where membresia_id=prev order by miembro_id)<>array(select unnest(p_members) order by 1) then
    raise exception 'Para renovar anticipadamente seleccione exactamente el mismo grupo';
  end if;
  insert into public.membresias(plan_id,plan_titulo,inicio,vence,precio_cobrado,cantidad_personas,precedente_id,request_id)
  values(pl.id,pl.titulo,starts,starts+pl.duracion_dias,pl.precio,pl.cantidad_personas,prev,p_request) returning id into m_id;
  insert into public.membresia_miembros(membresia_id,miembro_id) select m_id,unnest(p_members);
  insert into public.pagos(membresia_id,monto,metodo,pagador_id,registrado_por) values(m_id,pl.precio,p_method,p_payer,auth.uid());
  return m_id;
end $$;

create function gym_private.check_entry(p_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.miembros; m_id uuid; status text; allowed boolean; reason text;
begin
  perform gym_private.require_role(array['administrador','empleado','guarda']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162342);
  select * into m from public.miembros where codigo=p_code;
  if not found then return jsonb_build_object('permitida',false,'motivo','Código desconocido'); end if;
  m_id:=gym_private.current_membership(m.id);
  if m_id is not null then select estado into status from gym_private.membership_status(m_id); end if;
  if exists(select 1 from public.cierres where desde<=gym_private.today() and (hasta is null or hasta>gym_private.today())) then status:='cerrado'; end if;
  allowed:=coalesce(status in ('activa','por_vencer'),false);
  reason:=case status when 'cerrado' then 'Gimnasio cerrado' when 'congelada' then 'Membresía congelada' when 'vencida' then 'Membresía vencida' when 'pendiente' then 'Membresía pendiente' else case when allowed then 'Membresía vigente' else 'Sin membresía vigente' end end;
  insert into public.entradas(miembro_id,permitida,motivo,verificado_por) values(m.id,allowed,reason,auth.uid());
  return jsonb_build_object('permitida',allowed,'motivo',reason,'nombre',concat_ws(' ',m.nombre,m.apellido1,m.apellido2));
end $$;

create function gym_private.freeze(p_id uuid,p_freeze boolean,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare status text;
begin
  perform gym_private.require_role(array['administrador','empleado']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162342);
  if p_freeze then
    select estado into status from gym_private.membership_status(p_id);
    if status not in ('activa','por_vencer','congelada') or status is null then raise exception 'La membresía no se puede congelar'; end if;
    if not exists(select 1 from public.congelamientos where membresia_id=p_id and hasta is null) then
      insert into public.congelamientos(membresia_id,desde,motivo,registrado_por) values(p_id,gym_private.today(),trim(p_reason),auth.uid());
    end if;
  else
    update public.congelamientos set hasta=gym_private.today() where membresia_id=p_id and hasta is null;
  end if;
end $$;

create function gym_private.set_closure(p_close boolean,p_until date,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare d date:=gym_private.today();
begin
  perform gym_private.require_role(array['administrador']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162342);
  if p_close then
    if p_until is not null and p_until<=d then raise exception 'La reapertura debe ser posterior a hoy'; end if;
    if exists(select 1 from public.cierres where desde<=d and (hasta is null or hasta>d)) then raise exception 'Ya existe un cierre vigente'; end if;
    insert into public.cierres(desde,hasta,motivo,registrado_por) values(d,p_until,coalesce(p_reason,''),auth.uid());
  else
    update public.cierres set hasta=d where desde<=d and (hasta is null or hasta>d);
  end if;
end $$;

create function gym_private.change_role(p_user uuid,p_role public.gym_role,p_active boolean)
returns void language plpgsql security definer set search_path='' as $$
declare target public.usuarios;
begin
  perform gym_private.require_role(array['administrador']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162343);
  select * into strict target from public.usuarios where id=p_user for update;
  if target.rol='administrador' and target.activo and (p_role<>'administrador' or not p_active)
    and not exists(select 1 from public.usuarios where id<>p_user and rol='administrador' and activo) then
    raise exception 'Debe quedar un administrador activo';
  end if;
  update public.usuarios set rol=p_role,activo=p_active where id=p_user;
  if p_role='entrenador' then
    insert into public.entrenadores(auth_id,nombre) values(p_user,target.nombre) on conflict(auth_id) do nothing;
  end if;
end $$;

create function gym_private.add_client(p_code text)
returns uuid language plpgsql security definer set search_path='' as $$
declare trainer uuid; member uuid; result uuid;
begin
  perform gym_private.require_role(array['entrenador']::public.gym_role[]);
  select id into strict trainer from public.entrenadores where auth_id=auth.uid();
  select id into member from public.miembros where codigo=p_code;
  if member is null then raise exception 'Cliente no encontrado'; end if;
  insert into public.entrenador_clientes(entrenador_id,miembro_id) values(trainer,member)
  on conflict(entrenador_id,miembro_id) do update set miembro_id=excluded.miembro_id returning id into result;
  return result;
end $$;

create function gym_private.save_routine(p_id uuid,p_member uuid,p_title text,p_level text,p_duration integer,p_exercises jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare r_id uuid; r public.rutinas;
begin
  perform gym_private.require_role(array['miembro','entrenador']::public.gym_role[]);
  if p_id is null then
    if not (gym_private.own_member(p_member) or gym_private.trains(p_member)) then raise exception 'Cliente no autorizado' using errcode='42501'; end if;
    insert into public.rutinas(titulo,nivel,duracion_min,miembro_id,autor_id) values(trim(p_title),p_level,p_duration,p_member,auth.uid()) returning id into r_id;
  else
    select * into strict r from public.rutinas where id=p_id for update;
    if r.autor_id<>auth.uid() or r.miembro_id<>p_member then raise exception 'Solo el autor puede editar la rutina' using errcode='42501'; end if;
    update public.rutinas set titulo=trim(p_title),nivel=p_level,duracion_min=p_duration where id=p_id;
    r_id:=p_id;
    delete from public.ejercicios where rutina_id=r_id;
  end if;
  if jsonb_typeof(p_exercises)<>'array' or jsonb_array_length(p_exercises) not between 1 and 100 then raise exception 'Agregue de 1 a 100 ejercicios'; end if;
  insert into public.ejercicios(rutina_id,nombre,series,repeticiones,video_url,orden)
  select r_id,trim(e->>'nombre'),(e->>'series')::int,(e->>'repeticiones')::int,nullif(trim(e->>'video_url'),''),(n-1)::int
    from jsonb_array_elements(p_exercises) with ordinality as x(e,n);
  return r_id;
end $$;

-- Exposed invoker wrappers keep privileged implementations in a private schema.
create function public.registrar_miembro(p_nombre text,p_apellido1 text,p_apellido2 text,p_telefono text,p_correo text) returns public.miembros language sql set search_path='' as $$ select gym_private.register_member(p_nombre,p_apellido1,p_apellido2,p_telefono,p_correo) $$;
create function public.confirmar_pago(p_plan uuid,p_members uuid[],p_payer uuid,p_method public.payment_method,p_request uuid) returns uuid language sql set search_path='' as $$ select gym_private.charge(p_plan,p_members,p_payer,p_method,p_request) $$;
create function public.chequear_entrada(p_code text) returns jsonb language sql set search_path='' as $$ select gym_private.check_entry(p_code) $$;
create function public.congelar_membresia(p_id uuid,p_freeze boolean,p_reason text) returns void language sql set search_path='' as $$ select gym_private.freeze(p_id,p_freeze,p_reason) $$;
create function public.cambiar_cierre(p_close boolean,p_until date,p_reason text) returns void language sql set search_path='' as $$ select gym_private.set_closure(p_close,p_until,p_reason) $$;
create function public.cambiar_rol(p_user uuid,p_role public.gym_role,p_active boolean) returns void language sql set search_path='' as $$ select gym_private.change_role(p_user,p_role,p_active) $$;
create function public.agregar_cliente(p_code text) returns uuid language sql set search_path='' as $$ select gym_private.add_client(p_code) $$;
create function public.guardar_rutina(p_id uuid,p_member uuid,p_title text,p_level text,p_duration integer,p_exercises jsonb) returns uuid language sql set search_path='' as $$ select gym_private.save_routine(p_id,p_member,p_title,p_level,p_duration,p_exercises) $$;

revoke execute on all functions in schema gym_private from public,anon;
revoke execute on function gym_private.period(uuid) from authenticated;
grant execute on function gym_private.role() to anon;
grant execute on function gym_private.membership_status(uuid),gym_private.current_membership(uuid),
gym_private.register_member(text,text,text,text,text),gym_private.charge(uuid,uuid[],uuid,public.payment_method,uuid),
gym_private.check_entry(text),gym_private.freeze(uuid,boolean,text),gym_private.set_closure(boolean,date,text),
gym_private.change_role(uuid,public.gym_role,boolean),gym_private.add_client(text),gym_private.save_routine(uuid,uuid,text,text,integer,jsonb) to authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('registrar_miembro','confirmar_pago','chequear_entrada','congelar_membresia','cambiar_cierre','cambiar_rol','agregar_cliente','guardar_rutina') loop
    execute format('revoke execute on function %s from public,anon',f);
    execute format('grant execute on function %s to authenticated',f);
  end loop;
end $$;

