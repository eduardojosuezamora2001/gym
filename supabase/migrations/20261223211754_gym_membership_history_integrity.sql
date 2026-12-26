-- Use effective membership dates when selecting the latest paid period.
create or replace function gym_private.charge(p_plan uuid,p_members uuid[],p_payer uuid,p_method public.payment_method,p_request uuid)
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
    cross join lateral gym_private.period(m.id) effective
    where mm.miembro_id=member order by effective.vence desc,effective.inicio desc,m.created_at desc,m.id desc limit 1;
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

create or replace view public.v_pagos with (security_invoker=true) as
select p.*,gym_private.actor_name(p.registrado_por) registrado_nombre,
  case when m.id is not null then concat_ws(' ',m.nombre,m.apellido1,m.apellido2) end pagador_nombre
from public.pagos p left join public.miembros m on m.id=p.pagador_id;
