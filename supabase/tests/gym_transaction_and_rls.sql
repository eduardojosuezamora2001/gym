begin;

-- These fixtures and all operations below are rolled back.
insert into auth.users(id,email) values
('11111111-1111-4111-8111-111111111111','gym-admin-test@example.invalid'),
('22222222-2222-4222-8222-222222222222','gym-member-test@example.invalid'),
('33333333-3333-4333-8333-333333333333','gym-other-test@example.invalid'),
('44444444-4444-4444-8444-444444444444','gym-trainer-test@example.invalid'),
('55555555-5555-4555-8555-555555555555','gym-guard-test@example.invalid'),
('66666666-6666-4666-8666-666666666666','gym-employee-test@example.invalid');
insert into public.usuarios(id,correo,nombre,rol) values
('11111111-1111-4111-8111-111111111111','gym-admin-test@example.invalid','Test admin','administrador'),
('22222222-2222-4222-8222-222222222222','gym-member-test@example.invalid','Test member','miembro'),
('33333333-3333-4333-8333-333333333333','gym-other-test@example.invalid','Test other','miembro'),
('44444444-4444-4444-8444-444444444444','gym-trainer-test@example.invalid','Test trainer','entrenador'),
('55555555-5555-4555-8555-555555555555','gym-guard-test@example.invalid','Test guard','guarda'),
('66666666-6666-4666-8666-666666666666','gym-employee-test@example.invalid','Test employee','empleado');
insert into public.miembros(id,nombre,apellido1,apellido2,telefono,correo,codigo,auth_id) values
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Test','Member','One','12345678','gym-member-test@example.invalid','000001','22222222-2222-4222-8222-222222222222'),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Test','Member','Two','12345678','gym-other-test@example.invalid','000002','33333333-3333-4333-8333-333333333333'),
('dddddddd-dddd-4ddd-8ddd-dddddddddddd','Test','Member','Three','12345678',null,'000003',null),
('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','Test','Member','Four','12345678',null,'000004',null);
insert into public.entrenadores(auth_id,nombre) values('44444444-4444-4444-8444-444444444444','Test trainer');
insert into public.planes(id,titulo,precio,duracion_dias,cantidad_personas,activo) values
('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','Test shared plan',28000,30,2,true),
('aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa','Test single plan',2500,8,1,false);

-- A seven-day pause union (not the sum of the two overlapping ranges).
insert into public.membresias(id,plan_id,plan_titulo,inicio,vence,precio_cobrado,cantidad_personas,request_id) values
('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb','aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa','Test single plan',gym_private.today()-10,gym_private.today()-2,2500,1,'cccccccc-1111-4111-8111-cccccccccccc'),
('bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb','aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa','Test single plan',gym_private.today()-30,gym_private.today()-22,2500,1,'cccccccc-2222-4222-8222-cccccccccccc');
insert into public.membresia_miembros(membresia_id,miembro_id) values
('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb','dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
('bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee');
insert into public.pagos(membresia_id,monto,metodo,pagador_id,registrado_por) values
('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb',2500,'efectivo','dddddddd-dddd-4ddd-8ddd-dddddddddddd','11111111-1111-4111-8111-111111111111'),
('bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb',2500,'efectivo','eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','11111111-1111-4111-8111-111111111111');
insert into public.cierres(desde,hasta,motivo,registrado_por) values(gym_private.today()-8,gym_private.today()-4,'Test closure','11111111-1111-4111-8111-111111111111');
insert into public.congelamientos(membresia_id,desde,hasta,motivo,registrado_por) values('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb',gym_private.today()-6,gym_private.today()-1,'Test freeze','11111111-1111-4111-8111-111111111111');

set local role anon;
do $$ begin
 if not exists(select 1 from public.planes where id='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa')
   or exists(select 1 from public.planes where id='aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa') then raise exception 'Anonymous catalog failed'; end if;
 if has_table_privilege('anon','public.miembros','select') then raise exception 'Anonymous member data exposed'; end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$
declare p uuid:='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa'; m uuid; r uuid; next1 uuid; next2 uuid; result jsonb;
  members uuid[]:=array['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']::uuid[];
begin
 m:=public.confirmar_pago(p,members,members[1],'efectivo','cccccccc-cccc-4ccc-8ccc-cccccccccccc');
 r:=public.confirmar_pago(p,members,members[1],'efectivo','cccccccc-cccc-4ccc-8ccc-cccccccccccc');
 if m<>r or (select count(*) from public.pagos where membresia_id=m)<>1 then raise exception 'Payment idempotency failed'; end if;
 if (select count(*) from public.membresia_miembros where membresia_id=m)<>2 then raise exception 'Group size failed'; end if;
 update public.planes set precio=29000 where id=p;
 if (select precio_cobrado from public.membresias where id=m)<>28000 then raise exception 'Historical price changed'; end if;
 next1:=public.confirmar_pago(p,members,members[1],'efectivo','cccccccc-3333-4333-8333-cccccccccccc');
 next2:=public.confirmar_pago(p,members,members[1],'efectivo','cccccccc-4444-4444-8444-cccccccccccc');
 if (select precedente_id from public.membresias where id=next2)<>next1 then raise exception 'Renewal chain failed'; end if;
 if (select inicio from public.v_membresias where id=next1)<>(select vence from public.v_membresias where id=m) then raise exception 'Renewal overlap'; end if;
 if (select vence from public.v_membresias where id='bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb')<>gym_private.today()+5 then raise exception 'Overlapping closure and freeze counted twice'; end if;
 result:=public.chequear_entrada('000004');
 if (result->>'permitida')::boolean or result->>'motivo'<>'Membresía vencida' then raise exception 'Expired entry was not denied'; end if;
 result:=public.chequear_entrada('000001');
 if not (result->>'permitida')::boolean then raise exception 'Active entry failed: %',result; end if;
 perform public.congelar_membresia(m,true,'Test');
 if (public.chequear_entrada('000002')->>'permitida')::boolean then raise exception 'Shared freeze failed'; end if;
 perform public.congelar_membresia(m,false,'');
 perform public.cambiar_cierre(true,null,'Test');
 if (public.chequear_entrada('000001')->>'permitida')::boolean then raise exception 'Closure failed'; end if;
 perform public.cambiar_cierre(false,null,'');
 if (select count(*) from public.v_miembros where id=any(members) and estado='activa')<>2 then raise exception 'Staff directory failed'; end if;
 perform public.actualizar_miembro(members[2],'Test','Member','Two','88888888','gym-other-test@example.invalid');
 if (select codigo from public.miembros where id=members[2])<>'000002' then raise exception 'Changing contact changed access code'; end if;
 perform public.cambiar_rol('33333333-3333-4333-8333-333333333333','empleado',true);
 perform public.cambiar_rol('33333333-3333-4333-8333-333333333333','miembro',true);
 if (select count(*) from public.membresia_miembros where miembro_id=members[2])<>3 then raise exception 'Role change lost history'; end if;
 if (select count(*) from public.usuarios where rol='administrador' and activo)=1 then
   begin
     perform public.cambiar_rol('11111111-1111-4111-8111-111111111111','miembro',true);
     raise exception 'Last admin check failed' using errcode='P9999';
   exception when raise_exception then null; end;
 end if;
end $$;

select set_config('request.jwt.claim.sub','55555555-5555-4555-8555-555555555555',true);
do $$ declare m uuid; begin
 if not (public.chequear_entrada('000001')->>'permitida')::boolean then raise exception 'Guard entry failed'; end if;
 select membresia_id into m from public.v_miembros where codigo='000001';
 begin
   perform public.congelar_membresia(m,true,'Guard');
   raise exception 'Guard freeze permitted' using errcode='P9999';
 exception when insufficient_privilege then null; end;
 begin
   insert into public.notas_crm(miembro_id,texto,autor_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Guard note',auth.uid());
   raise exception 'Guard CRM write permitted' using errcode='P9999';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666666',true);
do $$ declare m uuid; begin
 select membresia_id into m from public.v_miembros where codigo='000001';
 perform public.congelar_membresia(m,true,'Employee');
 perform public.congelar_membresia(m,false,'');
 begin
   perform public.cambiar_cierre(true,null,'Employee');
   raise exception 'Employee closure permitted' using errcode='P9999';
 exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
do $$ begin
 if (select count(*) from public.miembros)<>1 or (select count(*) from public.v_membresias)<>3 then raise exception 'Member isolation failed'; end if;
 if (select count(*) from public.membresia_miembros)<>3 then raise exception 'Group privacy failed'; end if;
 if (select count(*) from public.v_membresias_por_miembro)<>3 or
    (select count(*) from public.v_pagos_por_miembro)<>3 or
    exists(select 1 from public.v_membresias_por_miembro where miembro_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') then
   raise exception 'Paginated membership history isolation failed';
 end if;
 begin
   perform public.chequear_entrada('000001');
   raise exception 'Member staff action allowed' using errcode='P9999';
 exception when insufficient_privilege then null; end;
 insert into public.perfiles_fisicos(miembro_id,altura_cm) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',170);
 insert into public.mediciones(miembro_id,fecha,peso_kg) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',gym_private.today(),70);
 perform public.guardar_rutina(null,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Test rutina','principiante',30,'[{"nombre":"Sentadilla","series":3,"repeticiones":10}]');
end $$;
select set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
do $$ begin
 if exists(select 1 from public.mediciones) or exists(select 1 from public.rutinas) then raise exception 'Private data exposed'; end if;
end $$;
select set_config('request.jwt.claim.sub','44444444-4444-4444-8444-444444444444',true);
do $$ begin
 perform public.agregar_cliente('000001');
 if (select count(*) from public.mediciones)<>1 then raise exception 'Trainer read failed'; end if;
 if exists(select 1 from public.pagos) then raise exception 'Trainer finance exposure'; end if;
 begin
   insert into public.mediciones(miembro_id,fecha,peso_kg) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',gym_private.today()-1,71);
   raise exception 'Trainer weight write permitted' using errcode='P9999';
 exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$
declare
  couple uuid := 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
  single_plan uuid := 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa';
  a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  c uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  d uuid := 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  expected date := gym_private.today()+5;
  paid date;
begin
  if public.inicio_renovacion(array[c,d])<>expected then raise exception 'Wrong start for active + expired'; end if;
  begin
    perform public.renovar_plan(couple,array[c,d],'efectivo',gen_random_uuid(),expected-1);
    raise exception 'Accepted obsolete start' using errcode='P9999';
  exception when raise_exception then null; end;
  paid:=public.renovar_plan(couple,array[c,d],'efectivo',gen_random_uuid(),expected);
  if paid<>expected or (public.chequear_entrada('000004')->>'permitida')::boolean or
     not (public.chequear_entrada('000003')->>'permitida')::boolean then raise exception 'Early shared entry'; end if;
  if (select estado from public.v_miembros where id=d)<>'pendiente' then raise exception 'Waiting member status failed'; end if;
  if exists(select 1 from public.pagos p join public.membresias m on m.id=p.membresia_id where m.plan_id=couple and p.pagador_id is not null) then raise exception 'Unexpected group payer'; end if;

  -- Split an existing pair, then regroup with two different expiration dates.
  update public.planes set activo=true where id=single_plan;
  perform public.renovar_plan(single_plan,array[a],'efectivo',gen_random_uuid(),gym_private.today()+90);
  perform public.renovar_plan(single_plan,array[b],'efectivo',gen_random_uuid(),gym_private.today()+90);
  perform public.renovar_plan(single_plan,array[b],'efectivo',gen_random_uuid(),gym_private.today()+98);
  if public.inicio_renovacion(array[a,b])<>gym_private.today()+106 then raise exception 'Latest expiry not used'; end if;
  paid:=public.renovar_plan(couple,array[b,a],'efectivo',gen_random_uuid(),gym_private.today()+106);
  if paid<>gym_private.today()+106 then raise exception 'Shared period mismatch'; end if;
end $$;
reset role;
rollback;
select 'passed' as gym_transaction_and_rls_tests;
