create function gym_private.actor_name(p_user uuid) returns text language sql stable security definer set search_path='' as $$
  select nombre from public.usuarios where id=p_user and gym_private.staff()
$$;
revoke execute on function gym_private.actor_name(uuid) from public,anon;
grant execute on function gym_private.actor_name(uuid) to authenticated;
create view public.v_notas_crm with (security_invoker=true) as
select n.*,gym_private.actor_name(n.autor_id) autor_nombre from public.notas_crm n;
create view public.v_pagos with (security_invoker=true) as
select p.*,gym_private.actor_name(p.registrado_por) registrado_nombre from public.pagos p;
create view public.v_congelamientos with (security_invoker=true) as
select f.*,gym_private.actor_name(f.registrado_por) registrado_nombre from public.congelamientos f;
revoke all on public.v_notas_crm,public.v_pagos,public.v_congelamientos from public,anon,authenticated;
grant select on public.v_notas_crm,public.v_pagos,public.v_congelamientos to authenticated;
