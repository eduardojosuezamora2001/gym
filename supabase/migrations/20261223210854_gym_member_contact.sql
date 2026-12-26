-- Contact details may be corrected in the CRM without changing the access code or
-- assigning a different email to an already linked Auth account.
create function gym_private.update_member(p_id uuid,p_nombre text,p_apellido1 text,p_apellido2 text,p_telefono text,p_correo text)
returns public.miembros language plpgsql security definer set search_path='' as $$
declare m public.miembros;
begin
  perform gym_private.require_role(array['administrador','empleado']::public.gym_role[]);
  select * into strict m from public.miembros where id=p_id for update;
  if m.auth_id is not null and m.correo is distinct from nullif(lower(trim(p_correo)),'') then
    raise exception 'El correo de una cuenta vinculada debe gestionarse mediante Supabase Auth';
  end if;
  update public.miembros set nombre=trim(p_nombre),apellido1=trim(p_apellido1),apellido2=trim(p_apellido2),
    telefono=trim(p_telefono),correo=nullif(lower(trim(p_correo)),'')
    where id=p_id returning * into m;
  return m;
end $$;
create function public.actualizar_miembro(p_id uuid,p_nombre text,p_apellido1 text,p_apellido2 text,p_telefono text,p_correo text)
returns public.miembros language sql set search_path='' as $$
  select gym_private.update_member(p_id,p_nombre,p_apellido1,p_apellido2,p_telefono,p_correo)
$$;
revoke execute on function gym_private.update_member(uuid,text,text,text,text,text) from public,anon;
revoke execute on function public.actualizar_miembro(uuid,text,text,text,text,text) from public,anon;
grant execute on function gym_private.update_member(uuid,text,text,text,text,text),public.actualizar_miembro(uuid,text,text,text,text,text) to authenticated;
