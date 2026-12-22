do $$
declare
  v_tabla text;
begin
  foreach v_tabla in array array['mesas', 'cuentas', 'rondas', 'avisos', 'productos', 'opciones'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_tabla
    ) then
      execute format('alter publication supabase_realtime add table public.%I', v_tabla);
    end if;
  end loop;
end;
$$;