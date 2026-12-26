-- Filter member histories in PostgreSQL before applying API pagination.
create view public.v_membresias_por_miembro with (security_invoker=true) as
select mm.miembro_id,m.*
from public.membresia_miembros mm join public.v_membresias m on m.id=mm.membresia_id;
create view public.v_pagos_por_miembro with (security_invoker=true) as
select mm.miembro_id,p.*
from public.membresia_miembros mm join public.v_pagos p on p.membresia_id=mm.membresia_id;
revoke all on public.v_membresias_por_miembro,public.v_pagos_por_miembro from public,anon,authenticated;
grant select on public.v_membresias_por_miembro,public.v_pagos_por_miembro to authenticated;
