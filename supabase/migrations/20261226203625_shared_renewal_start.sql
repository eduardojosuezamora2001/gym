-- Existing payment records retain their original payer. Shared sales have no designated payer.
alter table public.pagos alter column pagador_id drop not null;
-- A shared plan may split into separate renewals, or combine several prior plans.
alter table public.membresias drop constraint membresias_precedente_id_key;
create index membresias_precedente_idx on public.membresias(precedente_id);
alter table public.membresia_miembros add column espera_id uuid references public.membresias(id);
create index membresia_miembros_espera_idx on public.membresia_miembros(espera_id) where espera_id is not null;

create or replace function gym_private.period(p_id uuid)
returns table(inicio date, vence date) language plpgsql stable security definer set search_path = '' as $$
declare m public.membresias%rowtype; pause daterange; pause_start date; pause_end date;
begin
  select * into strict m from public.membresias where id=p_id;
  inicio := m.inicio;
  if m.precedente_id is not null then
    -- Shared renewals wait for every predecessor, even after a subsequent freeze.
    select greatest(m.inicio,max(p.vence)) into inicio
    from (
      select m.precedente_id as id
      union
      select mm.espera_id from public.membresia_miembros mm
      where mm.membresia_id=p_id and mm.espera_id is not null
    ) parents cross join lateral gym_private.period(parents.id) p;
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

create or replace function gym_private.current_membership(p_member uuid)
returns uuid language sql stable security definer set search_path='' as $$
  select m.id from public.membresia_miembros mm
  join public.membresias m on m.id=mm.membresia_id
  cross join lateral gym_private.period(m.id) p
  where mm.miembro_id=p_member and (gym_private.staff() or gym_private.own_member(p_member))
  order by case when p.inicio<=gym_private.today() and p.vence>gym_private.today() then 0
                when p.inicio>gym_private.today() then 1 else 2 end,
    case when p.inicio<=gym_private.today() then p.inicio end desc nulls last,
    p.inicio asc, m.created_at desc limit 1
$$;

create or replace function gym_private.check_entry(p_code text)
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
  reason:=case status when 'cerrado' then 'Gimnasio cerrado' when 'congelada' then 'Membresía congelada' when 'vencida' then 'Membresía vencida' when 'pendiente' then 'Plan en espera. Inicio previsto: ' || (select to_char(p.inicio,'DD/MM/YYYY') from gym_private.period(m_id) p) else case when allowed then 'Membresía vigente' else 'Sin membresía vigente' end end;
  insert into public.entradas(miembro_id,permitida,motivo,verificado_por) values(m.id,allowed,reason,auth.uid());
  return jsonb_build_object('permitida',allowed,'motivo',reason,'nombre',concat_ws(' ',m.nombre,m.apellido1,m.apellido2));
end $$;

-- The last paid period includes prepaid renewals. Ignore expired periods.
create function gym_private.renewal_queue(p_members uuid[])
returns table(member_id uuid,previous_id uuid,expiry date)
language sql stable security definer set search_path='' as $$
  select distinct on (mm.miembro_id) mm.miembro_id,m.id,p.vence
  from public.membresia_miembros mm join public.membresias m on m.id=mm.membresia_id
  cross join lateral gym_private.period(m.id) p
  where mm.miembro_id=any(p_members) and p.vence>gym_private.today()
  order by mm.miembro_id,p.vence desc,p.inicio desc,m.created_at desc,m.id desc
$$;
revoke execute on function gym_private.renewal_queue(uuid[]) from public,anon,authenticated;

create function gym_private.renewal_start(p_members uuid[])
returns date language plpgsql stable security definer set search_path='' as $$
begin
  perform gym_private.require_role(array['administrador','empleado','guarda']::public.gym_role[]);
  return (select greatest(gym_private.today(),max(q.expiry)) from gym_private.renewal_queue(p_members) q);
end $$;
create function public.inicio_renovacion(p_members uuid[]) returns date
language sql set search_path='' as $$ select gym_private.renewal_start(p_members) $$;
revoke execute on function gym_private.renewal_start(uuid[]), public.inicio_renovacion(uuid[]) from public,anon;
grant execute on function gym_private.renewal_start(uuid[]), public.inicio_renovacion(uuid[]) to authenticated;

create or replace function gym_private.charge(p_plan uuid,p_members uuid[],p_payer uuid,p_method public.payment_method,p_request uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare pl public.planes; existing uuid; m_id uuid; prev uuid; parent_ids uuid[]; member_ids uuid[]; d date:=gym_private.today(); starts date:=d;
begin
  perform gym_private.require_role(array['administrador','empleado','guarda']::public.gym_role[]);
  perform pg_advisory_xact_lock(4815162342);
  select id into existing from public.membresias where request_id=p_request;
  if found then
    if not exists(select 1 from public.membresias m join public.pagos p on p.membresia_id=m.id where m.id=existing and m.plan_id=p_plan and (p_payer is null or p.pagador_id=p_payer or (p.pagador_id is null and p_payer=any(p_members))) and p.metodo=p_method and p.registrado_por=auth.uid()
      and array(select mm.miembro_id from public.membresia_miembros mm where mm.membresia_id=m.id order by mm.miembro_id)=array(select unnest(p_members) order by 1)) then
      raise exception 'La solicitud ya fue utilizada con otros datos';
    end if;
    return existing;
  end if;
  select * into pl from public.planes where id=p_plan and activo for share;
  if not found then raise exception 'Plan no disponible'; end if;
  if cardinality(p_members) is distinct from pl.cantidad_personas or
     (select count(distinct u) from unnest(p_members) u)<>pl.cantidad_personas or
     (p_payer is not null and not coalesce(p_payer=any(p_members),false)) or
     (select count(*) from public.miembros where id=any(p_members))<>pl.cantidad_personas then
     raise exception 'Seleccione la cantidad de personas distintas que requiere el plan';
  end if;
  select array_agg(q.previous_id order by q.expiry desc nulls last,selected.member_id),
         array_agg(selected.member_id order by q.expiry desc nulls last,selected.member_id),
         greatest(d,max(q.expiry))
  into parent_ids,member_ids,starts
  from unnest(p_members) selected(member_id)
  left join gym_private.renewal_queue(p_members) q using(member_id);
  prev:=parent_ids[1];
  insert into public.membresias(plan_id,plan_titulo,inicio,vence,precio_cobrado,cantidad_personas,precedente_id,request_id)
  values(pl.id,pl.titulo,starts,starts+pl.duracion_dias,pl.precio,pl.cantidad_personas,prev,p_request) returning id into m_id;
  insert into public.membresia_miembros(membresia_id,miembro_id,espera_id)
    select m_id,u.member_id,nullif(u.previous_id,prev)
    from unnest(member_ids,parent_ids) u(member_id,previous_id);
  insert into public.pagos(membresia_id,monto,metodo,pagador_id,registrado_por) values(m_id,pl.precio,p_method,case when pl.cantidad_personas=1 then p_members[1] end,auth.uid());
  return m_id;
end $$;

-- Reject a stale quotation inside the same transaction as the charge.
create function public.renovar_plan(p_plan uuid,p_members uuid[],p_method public.payment_method,p_request uuid,p_start date)
returns date language plpgsql set search_path='' as $$
declare membership uuid; actual date;
begin
  membership:=gym_private.charge(p_plan,p_members,null,p_method,p_request);
  select m.inicio into strict actual from public.membresias m where m.id=membership;
  if actual is distinct from p_start then
    raise exception 'Cambió la fecha de inicio. Vuelve a seleccionar a los integrantes para revisar el vencimiento.';
  end if;
  return actual;
end $$;
revoke execute on function public.renovar_plan(uuid,uuid[],public.payment_method,uuid,date) from public,anon;
grant execute on function public.renovar_plan(uuid,uuid[],public.payment_method,uuid,date) to authenticated;

create or replace view public.v_miembros with (security_invoker=true) as
select m.*, concat_ws(' ',m.nombre,m.apellido1,m.apellido2) nombre_completo,
  concat_ws(' ',m.nombre,m.apellido1,m.apellido2,m.codigo,m.correo,m.telefono) busqueda,
  v.id membresia_id,v.plan_titulo,v.vence,coalesce(v.estado,'sin_membresia') estado,v.dias_restantes,v.inicio
from public.miembros m
left join public.v_membresias v on v.id=gym_private.current_membership(m.id);
