create or replace function public.rol_actual()
returns public.rol_personal
language sql
stable
security definer
set search_path = ''
as $$
  select p.rol from public.perfiles p where p.id = auth.uid() and p.activo
$$;

alter table public.perfiles enable row level security;
alter table public.negocio enable row level security;
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.grupos_opciones enable row level security;
alter table public.opciones enable row level security;
alter table public.mesas enable row level security;
alter table public.cuentas enable row level security;
alter table public.rondas enable row level security;
alter table public.partidas enable row level security;
alter table public.pagos enable row level security;
alter table public.avisos enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.negocio, public.categorias, public.productos, public.grupos_opciones, public.opciones to anon, authenticated;
grant select on public.perfiles, public.mesas, public.cuentas, public.rondas, public.partidas, public.pagos, public.avisos to authenticated;
grant execute on function public.rol_actual() to authenticated;

create policy catalogo_lectura on public.negocio for select to anon, authenticated using (true);
create policy catalogo_lectura on public.categorias for select to anon, authenticated using (activa);
create policy catalogo_lectura on public.productos for select to anon, authenticated using (activo);
create policy catalogo_lectura on public.grupos_opciones for select to anon, authenticated using (true);
create policy catalogo_lectura on public.opciones for select to anon, authenticated using (true);

create policy perfil_propio_o_dueno on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.rol_actual()) = 'dueno');

create policy personal_lectura on public.mesas for select to authenticated using ((select public.rol_actual()) is not null);
create policy personal_lectura on public.cuentas for select to authenticated using ((select public.rol_actual()) is not null);
create policy personal_lectura on public.rondas for select to authenticated using ((select public.rol_actual()) is not null);
create policy personal_lectura on public.partidas for select to authenticated using ((select public.rol_actual()) is not null);
create policy personal_lectura on public.avisos for select to authenticated using ((select public.rol_actual()) in ('dueno', 'mesero'));
create policy cobro_lectura on public.pagos for select to authenticated using ((select public.rol_actual()) in ('dueno', 'mesero'));