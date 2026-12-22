create or replace function public.exigir_rol(p_roles public.rol_personal[])
returns public.perfiles
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles;
begin
  select * into v_perfil from public.perfiles where id = auth.uid() and activo;
  if v_perfil.id is null or not (v_perfil.rol = any (p_roles)) then
    raise exception 'NO_AUTORIZADO' using errcode = 'P0001';
  end if;
  return v_perfil;
end;
$$;

create or replace function public.mesa_por_token(p_token text)
returns public.mesas
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas;
begin
  if p_token is null or p_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;
  select * into v_mesa from public.mesas where token_qr = p_token::uuid and activa;
  return v_mesa;
end;
$$;

create or replace function public.cuenta_json(p_cuenta_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'tipo', c.tipo,
    'mesa_id', c.mesa_id,
    'mesa_numero', m.numero,
    'cliente_nombre', c.cliente_nombre,
    'mesero', p.nombre,
    'personas', c.personas,
    'estado', c.estado,
    'abierta_en', c.abierta_en,
    'cerrada_en', c.cerrada_en,
    'metodo_pago', (select pg.metodo from public.pagos pg where pg.cuenta_id = c.id order by pg.registrado_en desc limit 1),
    'subtotal', c.subtotal,
    'propina', c.propina,
    'total', c.total,
    'rondas', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'numero', r.numero,
          'estado', r.estado,
          'enviada_en', r.enviada_en,
          'iniciada_en', r.iniciada_en,
          'lista_en', r.lista_en,
          'entregada_en', r.entregada_en,
          'partidas', coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id', pt.id,
                'producto_id', pt.producto_id,
                'nombre', pt.nombre,
                'cantidad', pt.cantidad,
                'precio_unitario', pt.precio_unitario,
                'opciones', to_jsonb(pt.opciones),
                'nota', pt.nota,
                'estado', pt.estado
              ) order by pt.id
            ) from public.partidas pt where pt.ronda_id = r.id
          ), '[]'::jsonb)
        ) order by r.numero
      ) from public.rondas r where r.cuenta_id = c.id
    ), '[]'::jsonb)
  )
  from public.cuentas c
  join public.perfiles p on p.id = c.mesero_id
  left join public.mesas m on m.id = c.mesa_id
  where c.id = p_cuenta_id
$$;

create or replace function public.ticket_json(p_ronda_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'ronda_id', r.id,
    'cuenta_tipo', c.tipo,
    'etiqueta', case when c.tipo = 'mesa' then 'Mesa ' || m.numero else 'Para llevar · ' || c.cliente_nombre end,
    'mesero', p.nombre,
    'personas', c.personas,
    'numero_ronda', r.numero,
    'estado', r.estado,
    'enviada_en', r.enviada_en,
    'iniciada_en', r.iniciada_en,
    'lista_en', r.lista_en,
    'partidas', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', pt.id,
          'nombre', pt.nombre,
          'cantidad', pt.cantidad,
          'precio_unitario', pt.precio_unitario,
          'opciones', to_jsonb(pt.opciones),
          'nota', pt.nota,
          'estado', pt.estado
        ) order by pt.id
      ) from public.partidas pt where pt.ronda_id = r.id and pt.estado = 'activa'
    ), '[]'::jsonb)
  )
  from public.rondas r
  join public.cuentas c on c.id = r.cuenta_id
  join public.perfiles p on p.id = c.mesero_id
  left join public.mesas m on m.id = c.mesa_id
  where r.id = p_ronda_id
$$;

create or replace function public.recalcular_cuenta(p_cuenta_id uuid)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subtotal numeric(10, 2);
begin
  select coalesce(sum(pt.cantidad * pt.precio_unitario), 0) into v_subtotal
  from public.partidas pt
  join public.rondas r on r.id = pt.ronda_id
  where r.cuenta_id = p_cuenta_id and pt.estado = 'activa';
  update public.cuentas set subtotal = v_subtotal, total = v_subtotal + propina where id = p_cuenta_id;
  return v_subtotal;
end;
$$;

create or replace function public.obtener_menu()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', ca.id,
      'nombre', ca.nombre,
      'orden', ca.orden,
      'productos', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', pr.id,
            'categoria_id', pr.categoria_id,
            'nombre', pr.nombre,
            'descripcion', pr.descripcion,
            'precio_base', pr.precio_base,
            'unidad', pr.unidad,
            'foto_url', pr.foto_url,
            'etiqueta', pr.etiqueta,
            'disponible', pr.disponible,
            'orden', pr.orden,
            'grupos', coalesce((
              select jsonb_agg(
                jsonb_build_object(
                  'id', g.id,
                  'nombre', g.nombre,
                  'seleccion', g.seleccion,
                  'requerido', g.requerido,
                  'orden', g.orden,
                  'opciones', coalesce((
                    select jsonb_agg(
                      jsonb_build_object(
                        'id', o.id,
                        'nombre', o.nombre,
                        'precio_extra', o.precio_extra,
                        'disponible', o.disponible,
                        'orden', o.orden
                      ) order by o.orden
                    ) from public.opciones o where o.grupo_id = g.id
                  ), '[]'::jsonb)
                ) order by g.orden
              ) from public.grupos_opciones g where g.producto_id = pr.id
            ), '[]'::jsonb)
          ) order by pr.orden
        ) from public.productos pr where pr.categoria_id = ca.id and pr.activo
      ), '[]'::jsonb)
    ) order by ca.orden
  ), '[]'::jsonb)
  from public.categorias ca
  where ca.activa
$$;

create or replace function public.obtener_negocio()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nombre', n.nombre,
    'horario', n.horario,
    'telefono', n.telefono,
    'whatsapp', n.whatsapp,
    'direccion', n.direccion,
    'redes', n.redes,
    'url_resenas', n.url_resenas
  )
  from public.negocio n
  where n.id = 1
$$;

create or replace function public.resolver_mesa(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mesa public.mesas := public.mesa_por_token(p_token);
begin
  if v_mesa.id is null then
    return null;
  end if;
  return jsonb_build_object('numero', v_mesa.numero);
end;
$$;

create or replace function public.crear_aviso(p_token text, p_tipo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_espera constant interval := interval '60 seconds';
  v_mesa public.mesas;
  v_tipo public.tipo_aviso;
  v_ultimo timestamptz;
  v_aviso public.avisos;
begin
  if p_tipo is null or p_tipo not in ('llamar_mesero', 'pedir_cuenta') then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  v_tipo := p_tipo::public.tipo_aviso;
  v_mesa := public.mesa_por_token(p_token);
  if v_mesa.id is null then
    raise exception 'MESA_INVALIDA' using errcode = 'P0001';
  end if;
  perform 1 from public.mesas where id = v_mesa.id for update;
  select max(creado_en) into v_ultimo from public.avisos where mesa_id = v_mesa.id and tipo = v_tipo;
  if v_ultimo is not null and now() - v_ultimo < v_espera then
    raise exception 'LIMITE' using errcode = 'P0001',
      detail = ceil(extract(epoch from (v_espera - (now() - v_ultimo))))::int::text;
  end if;
  insert into public.avisos (mesa_id, tipo) values (v_mesa.id, v_tipo) returning * into v_aviso;
  if v_tipo = 'pedir_cuenta' then
    update public.mesas set estado = 'por_cobrar' where id = v_mesa.id and estado = 'ocupada';
  end if;
  return jsonb_build_object('id', v_aviso.id, 'mesa_numero', v_mesa.numero, 'tipo', v_aviso.tipo, 'creado_en', v_aviso.creado_en);
end;
$$;

create or replace function public.listar_avisos_pendientes()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  return coalesce((
    select jsonb_agg(
      jsonb_build_object('id', a.id, 'mesa_numero', m.numero, 'tipo', a.tipo, 'creado_en', a.creado_en)
      order by a.creado_en
    )
    from public.avisos a
    join public.mesas m on m.id = a.mesa_id
    where a.estado = 'pendiente'
  ), '[]'::jsonb);
end;
$$;

create or replace function public.atender_aviso(p_aviso_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
begin
  update public.avisos
  set estado = 'atendido', atendido_en = now(), atendido_por = v_perfil.id
  where id = p_aviso_id;
  if not found then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.obtener_perfil()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles;
  v_correo text;
begin
  select * into v_perfil from public.perfiles where id = auth.uid() and activo;
  if v_perfil.id is null then
    return null;
  end if;
  select email into v_correo from auth.users where id = v_perfil.id;
  return jsonb_build_object('id', v_perfil.id, 'nombre', v_perfil.nombre, 'correo', v_correo, 'rol', v_perfil.rol);
end;
$$;

create or replace function public.listar_mesas()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'numero', m.numero,
        'estado', m.estado,
        'cuenta_id', c.id,
        'personas', c.personas,
        'abierta_en', c.abierta_en,
        'total', coalesce(c.subtotal, 0),
        'mesero', p.nombre,
        'rondas_listas', (select count(*) from public.rondas r where r.cuenta_id = c.id and r.estado = 'lista'),
        'avisos', coalesce((
          select jsonb_agg(distinct a.tipo) from public.avisos a where a.mesa_id = m.id and a.estado = 'pendiente'
        ), '[]'::jsonb)
      ) order by m.numero
    )
    from public.mesas m
    left join public.cuentas c on c.mesa_id = m.id and c.estado = 'abierta'
    left join public.perfiles p on p.id = c.mesero_id
    where m.activa
  ), '[]'::jsonb);
end;
$$;

create or replace function public.listar_para_llevar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'cliente_nombre', c.cliente_nombre,
        'abierta_en', c.abierta_en,
        'total', c.subtotal,
        'mesero', p.nombre,
        'rondas_listas', (select count(*) from public.rondas r where r.cuenta_id = c.id and r.estado = 'lista')
      ) order by c.abierta_en
    )
    from public.cuentas c
    join public.perfiles p on p.id = c.mesero_id
    where c.tipo = 'llevar' and c.estado = 'abierta'
  ), '[]'::jsonb);
end;
$$;

create or replace function public.obtener_cuenta(p_cuenta_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cuenta jsonb;
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_cuenta := public.cuenta_json(p_cuenta_id);
  if v_cuenta is null then
    raise exception 'CUENTA_NO_ENCONTRADA' using errcode = 'P0001';
  end if;
  return v_cuenta;
end;
$$;

create or replace function public.abrir_cuenta(p_mesa_id text, p_personas integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_mesa public.mesas;
  v_cuenta_id uuid;
begin
  if p_personas is null or p_personas not between 1 and 20 then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  select * into v_mesa from public.mesas where id = p_mesa_id and activa for update;
  if v_mesa.id is null then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  if v_mesa.estado <> 'libre' or exists (select 1 from public.cuentas where mesa_id = v_mesa.id and estado = 'abierta') then
    raise exception 'MESA_NO_DISPONIBLE' using errcode = 'P0001';
  end if;
  insert into public.cuentas (tipo, mesa_id, personas, mesero_id)
  values ('mesa', v_mesa.id, p_personas, v_perfil.id)
  returning id into v_cuenta_id;
  update public.mesas set estado = 'ocupada' where id = v_mesa.id;
  return public.cuenta_json(v_cuenta_id);
end;
$$;

create or replace function public.abrir_para_llevar(p_cliente_nombre text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_nombre text := btrim(regexp_replace(coalesce(p_cliente_nombre, ''), '\s+', ' ', 'g'));
  v_cuenta_id uuid;
begin
  if char_length(v_nombre) not between 1 and 40 then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  insert into public.cuentas (tipo, cliente_nombre, mesero_id)
  values ('llevar', v_nombre, v_perfil.id)
  returning id into v_cuenta_id;
  return public.cuenta_json(v_cuenta_id);
end;
$$;

create or replace function public.agregar_ronda(p_cuenta_id uuid, p_partidas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_cuenta public.cuentas;
  v_ronda_id uuid;
  v_numero smallint;
  v_partida jsonb;
  v_producto public.productos;
  v_cantidad integer;
  v_ids text[];
  v_nota text;
  v_grupo record;
  v_elegidas integer;
  v_extra numeric(10, 2);
  v_nombres text[];
begin
  if p_partidas is null or jsonb_typeof(p_partidas) <> 'array' or jsonb_array_length(p_partidas) not between 1 and 50 then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;

  select * into v_cuenta from public.cuentas where id = p_cuenta_id for update;
  if v_cuenta.id is null then
    raise exception 'CUENTA_NO_ENCONTRADA' using errcode = 'P0001';
  end if;
  if v_cuenta.estado <> 'abierta' then
    raise exception 'CUENTA_CERRADA' using errcode = 'P0001';
  end if;

  select coalesce(max(numero), 0) + 1 into v_numero from public.rondas where cuenta_id = v_cuenta.id;
  insert into public.rondas (cuenta_id, numero, enviada_por)
  values (v_cuenta.id, v_numero, v_perfil.id)
  returning id into v_ronda_id;

  for v_partida in select value from jsonb_array_elements(p_partidas) loop
    if jsonb_typeof(v_partida) <> 'object'
      or jsonb_typeof(v_partida -> 'cantidad') <> 'number'
      or jsonb_typeof(coalesce(v_partida -> 'opcion_ids', '[]'::jsonb)) <> 'array'
      or jsonb_typeof(v_partida -> 'producto_id') <> 'string' then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    if (v_partida ->> 'cantidad') !~ '^[0-9]+$' then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    v_cantidad := (v_partida ->> 'cantidad')::integer;
    if v_cantidad not between 1 and 20 then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;

    select * into v_producto from public.productos where id = v_partida ->> 'producto_id' and activo;
    if v_producto.id is null then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    if not v_producto.disponible then
      raise exception 'PRODUCTO_AGOTADO' using errcode = 'P0001';
    end if;

    select coalesce(array_agg(value), '{}') into v_ids
    from jsonb_array_elements_text(coalesce(v_partida -> 'opcion_ids', '[]'::jsonb));
    if cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x) then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from unnest(v_ids) x
      where not exists (
        select 1 from public.opciones o join public.grupos_opciones g on g.id = o.grupo_id
        where o.id = x and g.producto_id = v_producto.id
      )
    ) then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.opciones o where o.id = any (v_ids) and not o.disponible) then
      raise exception 'PRODUCTO_AGOTADO' using errcode = 'P0001';
    end if;

    for v_grupo in select g.id, g.seleccion, g.requerido from public.grupos_opciones g where g.producto_id = v_producto.id loop
      select count(*) into v_elegidas from public.opciones o where o.grupo_id = v_grupo.id and o.id = any (v_ids);
      if (v_grupo.seleccion = 'unica' and v_elegidas > 1) or (v_grupo.requerido and v_elegidas = 0) then
        raise exception 'DATOS' using errcode = 'P0001';
      end if;
    end loop;

    select coalesce(sum(o.precio_extra), 0),
           coalesce(array_agg(o.nombre order by g.orden, o.orden), '{}')
      into v_extra, v_nombres
    from public.opciones o join public.grupos_opciones g on g.id = o.grupo_id
    where o.id = any (v_ids);

    if v_partida ? 'nota' and jsonb_typeof(v_partida -> 'nota') not in ('string', 'null') then
      raise exception 'DATOS' using errcode = 'P0001';
    end if;
    v_nota := nullif(left(btrim(regexp_replace(coalesce(v_partida ->> 'nota', ''), '\s+', ' ', 'g')), 120), '');

    insert into public.partidas (ronda_id, producto_id, nombre, cantidad, precio_unitario, opcion_ids, opciones, nota)
    values (v_ronda_id, v_producto.id, v_producto.nombre, v_cantidad, v_producto.precio_base + v_extra, v_ids, v_nombres, v_nota);
  end loop;

  perform public.recalcular_cuenta(v_cuenta.id);
  return (
    select jsonb_build_object(
      'id', r.id, 'numero', r.numero, 'estado', r.estado, 'enviada_en', r.enviada_en,
      'iniciada_en', r.iniciada_en, 'lista_en', r.lista_en, 'entregada_en', r.entregada_en,
      'partidas', (public.ticket_json(r.id)) -> 'partidas'
    )
    from public.rondas r where r.id = v_ronda_id
  );
end;
$$;

create or replace function public.listar_tickets()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_rol(array['cocina', 'dueno']::public.rol_personal[]);
  return coalesce((
    select jsonb_agg(public.ticket_json(r.id) order by r.enviada_en)
    from public.rondas r
    join public.cuentas c on c.id = r.cuenta_id
    where c.estado <> 'cancelada' and r.estado in ('pendiente', 'en_preparacion', 'lista')
  ), '[]'::jsonb);
end;
$$;

create or replace function public.cambiar_estado_ronda(p_ronda_id uuid, p_estado text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ronda public.rondas;
  v_nuevo public.estado_ronda;
begin
  perform public.exigir_rol(array['cocina', 'dueno']::public.rol_personal[]);
  if p_estado is null or p_estado not in ('pendiente', 'en_preparacion', 'lista') then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  v_nuevo := p_estado::public.estado_ronda;
  select r.* into v_ronda
  from public.rondas r join public.cuentas c on c.id = r.cuenta_id
  where r.id = p_ronda_id and c.estado <> 'cancelada'
  for update of r;
  if v_ronda.id is null or not (
    (v_ronda.estado = 'pendiente' and v_nuevo = 'en_preparacion')
    or (v_ronda.estado = 'en_preparacion' and v_nuevo in ('lista', 'pendiente'))
    or (v_ronda.estado = 'lista' and v_nuevo = 'en_preparacion')
  ) then
    raise exception 'RONDA_NO_DISPONIBLE' using errcode = 'P0001';
  end if;
  update public.rondas set
    estado = v_nuevo,
    iniciada_en = case
      when v_nuevo = 'pendiente' then null
      when v_nuevo = 'en_preparacion' and v_ronda.estado = 'pendiente' then now()
      else iniciada_en end,
    lista_en = case when v_nuevo = 'lista' then now() else null end
  where id = v_ronda.id;
  return public.ticket_json(v_ronda.id);
end;
$$;

create or replace function public.entregar_ronda(p_ronda_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ronda public.rondas;
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  select r.* into v_ronda
  from public.rondas r join public.cuentas c on c.id = r.cuenta_id
  where r.id = p_ronda_id and c.estado = 'abierta'
  for update of r;
  if v_ronda.id is null or v_ronda.estado <> 'lista' then
    raise exception 'RONDA_NO_DISPONIBLE' using errcode = 'P0001';
  end if;
  update public.rondas set estado = 'entregada', entregada_en = now() where id = v_ronda.id;
  return (
    select jsonb_build_object(
      'id', r.id, 'numero', r.numero, 'estado', r.estado, 'enviada_en', r.enviada_en,
      'iniciada_en', r.iniciada_en, 'lista_en', r.lista_en, 'entregada_en', r.entregada_en,
      'partidas', (public.ticket_json(r.id)) -> 'partidas'
    )
    from public.rondas r where r.id = v_ronda.id
  );
end;
$$;

create or replace function public.cerrar_cuenta(p_cuenta_id uuid, p_metodo text, p_propina numeric)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_cuenta public.cuentas;
  v_subtotal numeric(10, 2);
  v_propina numeric(10, 2) := round(p_propina, 2);
begin
  if p_metodo is null or p_metodo not in ('efectivo', 'tarjeta') or v_propina is null or v_propina < 0 then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  select * into v_cuenta from public.cuentas where id = p_cuenta_id for update;
  if v_cuenta.id is null then
    raise exception 'CUENTA_NO_ENCONTRADA' using errcode = 'P0001';
  end if;
  if v_cuenta.estado <> 'abierta' then
    raise exception 'CUENTA_CERRADA' using errcode = 'P0001';
  end if;
  v_subtotal := public.recalcular_cuenta(v_cuenta.id);
  if v_subtotal <= 0 then
    raise exception 'CUENTA_VACIA' using errcode = 'P0001';
  end if;
  if v_propina > v_subtotal then
    raise exception 'DATOS' using errcode = 'P0001';
  end if;
  update public.cuentas set
    estado = 'cerrada',
    cerrada_en = now(),
    cerrada_por = v_perfil.id,
    subtotal = v_subtotal,
    propina = v_propina,
    total = v_subtotal + v_propina
  where id = v_cuenta.id;
  insert into public.pagos (cuenta_id, metodo, monto, propina, registrado_por)
  values (v_cuenta.id, p_metodo::public.metodo_pago, v_subtotal, v_propina, v_perfil.id);
  if v_cuenta.mesa_id is not null then
    update public.mesas set estado = 'por_limpiar' where id = v_cuenta.mesa_id;
    update public.avisos set estado = 'atendido', atendido_en = now(), atendido_por = v_perfil.id
    where mesa_id = v_cuenta.mesa_id and estado = 'pendiente';
  end if;
  return public.cuenta_json(v_cuenta.id);
end;
$$;

create or replace function public.cancelar_cuenta_vacia(p_cuenta_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  v_cuenta public.cuentas;
begin
  select * into v_cuenta from public.cuentas where id = p_cuenta_id for update;
  if v_cuenta.id is null then
    raise exception 'CUENTA_NO_ENCONTRADA' using errcode = 'P0001';
  end if;
  if v_cuenta.estado <> 'abierta' then
    raise exception 'CUENTA_CERRADA' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.rondas where cuenta_id = v_cuenta.id) then
    raise exception 'CUENTA_CON_PEDIDOS' using errcode = 'P0001';
  end if;
  update public.cuentas set estado = 'cancelada', cerrada_en = now(), cerrada_por = v_perfil.id where id = v_cuenta.id;
  if v_cuenta.mesa_id is not null then
    update public.mesas set estado = 'libre' where id = v_cuenta.mesa_id;
  end if;
end;
$$;

create or replace function public.liberar_mesa(p_mesa_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_rol(array['mesero', 'dueno']::public.rol_personal[]);
  update public.mesas set estado = 'libre' where id = p_mesa_id and estado = 'por_limpiar';
  if not found then
    raise exception 'MESA_NO_DISPONIBLE' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.obtener_menu() to anon, authenticated;
grant execute on function public.obtener_negocio() to anon, authenticated;
grant execute on function public.resolver_mesa(text) to anon, authenticated;
grant execute on function public.crear_aviso(text, text) to anon, authenticated;

grant execute on function public.rol_actual() to authenticated;
grant execute on function public.obtener_perfil() to authenticated;
grant execute on function public.listar_avisos_pendientes() to authenticated;
grant execute on function public.atender_aviso(uuid) to authenticated;
grant execute on function public.listar_mesas() to authenticated;
grant execute on function public.listar_para_llevar() to authenticated;
grant execute on function public.obtener_cuenta(uuid) to authenticated;
grant execute on function public.abrir_cuenta(text, integer) to authenticated;
grant execute on function public.abrir_para_llevar(text) to authenticated;
grant execute on function public.agregar_ronda(uuid, jsonb) to authenticated;
grant execute on function public.listar_tickets() to authenticated;
grant execute on function public.cambiar_estado_ronda(uuid, text) to authenticated;
grant execute on function public.entregar_ronda(uuid) to authenticated;
grant execute on function public.cerrar_cuenta(uuid, text, numeric) to authenticated;
grant execute on function public.cancelar_cuenta_vacia(uuid) to authenticated;
grant execute on function public.liberar_mesa(text) to authenticated;