-- Anonymous users can see active plans without executing staff-only helpers.
drop policy planes_read on public.planes;
create policy planes_public_read on public.planes for select to anon using (activo);
create policy planes_authenticated_read on public.planes for select to authenticated using (activo or (select gym_private.staff()));
-- Keep administrative actor identifiers out of the anonymous response.
revoke select on public.cierres from anon;
grant select(id,desde,hasta,motivo) on public.cierres to anon;

-- Associate an invitation with an auth account atomically, only from the trusted backend.
create function public.vincular_cuenta(p_user uuid,p_email text,p_name text,p_role public.gym_role,p_member uuid)
returns void language plpgsql set search_path='' as $$
begin
  if current_user <> 'service_role' then raise exception 'Permiso insuficiente' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(4815162343);
  if p_member is not null and not exists(select 1 from public.miembros where id=p_member and lower(correo)=lower(p_email) and (auth_id is null or auth_id=p_user)) then
    raise exception 'El correo no corresponde a la persona registrada';
  end if;
  insert into public.usuarios(id,correo,nombre,rol) values(p_user,lower(p_email),trim(p_name),p_role)
  on conflict(id) do nothing;
  if not exists(select 1 from public.usuarios where id=p_user and lower(correo)=lower(p_email)) then
    raise exception 'El correo no corresponde a la cuenta';
  end if;
  if p_member is not null then update public.miembros set auth_id=p_user where id=p_member; end if;
  if p_role='entrenador' then
    insert into public.entrenadores(auth_id,nombre) values(p_user,trim(p_name)) on conflict(auth_id) do nothing;
  end if;
end $$;
revoke execute on function public.vincular_cuenta(uuid,text,text,public.gym_role,uuid) from public,anon,authenticated;
grant execute on function public.vincular_cuenta(uuid,text,text,public.gym_role,uuid) to service_role;
