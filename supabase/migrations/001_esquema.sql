create type public.rol_personal as enum ('dueno', 'mesero', 'cocina');
create type public.estado_mesa as enum ('libre', 'ocupada', 'por_cobrar', 'por_limpiar');
create type public.tipo_cuenta as enum ('mesa', 'llevar');
create type public.estado_cuenta as enum ('abierta', 'cerrada', 'cancelada');
create type public.estado_ronda as enum ('pendiente', 'en_preparacion', 'lista', 'entregada');
create type public.estado_partida as enum ('activa', 'cancelada');
create type public.metodo_pago as enum ('efectivo', 'tarjeta');
create type public.tipo_aviso as enum ('llamar_mesero', 'pedir_cuenta');
create type public.estado_aviso as enum ('pendiente', 'atendido');
create type public.seleccion_grupo as enum ('unica', 'multiple');

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  rol public.rol_personal not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.negocio (
  id smallint primary key default 1 check (id = 1),
  nombre text not null check (char_length(nombre) between 1 and 120),
  horario text,
  telefono text,
  whatsapp text,
  direccion text,
  redes jsonb not null default '[]'::jsonb check (jsonb_typeof(redes) = 'array'),
  url_resenas text check (url_resenas is null or url_resenas ~ '^https://'),
  actualizado_en timestamptz not null default now()
);

create table public.categorias (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nombre text not null check (char_length(nombre) between 1 and 60),
  orden integer not null default 0,
  activa boolean not null default true
);

create table public.productos (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  categoria_id text not null references public.categorias (id),
  nombre text not null check (char_length(nombre) between 1 and 80),
  descripcion text check (char_length(descripcion) <= 300),
  precio_base numeric(10, 2) not null check (precio_base >= 0),
  unidad text check (char_length(unidad) <= 30),
  foto_url text check (foto_url is null or foto_url ~ '^https://'),
  etiqueta text check (char_length(etiqueta) <= 30),
  disponible boolean not null default true,
  activo boolean not null default true,
  orden integer not null default 0
);

create table public.grupos_opciones (
  id text primary key check (id ~ '^[a-z0-9.-]+$'),
  producto_id text not null references public.productos (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  seleccion public.seleccion_grupo not null,
  requerido boolean not null default false,
  orden integer not null default 0
);

create table public.opciones (
  id text primary key check (id ~ '^[a-z0-9.-]+$'),
  grupo_id text not null references public.grupos_opciones (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  precio_extra numeric(10, 2) not null default 0 check (precio_extra >= 0),
  disponible boolean not null default true,
  orden integer not null default 0
);

create table public.mesas (
  id text primary key check (id ~ '^mesa-[0-9]+$'),
  numero smallint not null unique check (numero > 0),
  token_qr uuid not null unique default gen_random_uuid(),
  estado public.estado_mesa not null default 'libre',
  activa boolean not null default true
);

create table public.cuentas (
  id uuid primary key default gen_random_uuid(),
  tipo public.tipo_cuenta not null,
  mesa_id text references public.mesas (id),
  cliente_nombre text,
  personas smallint,
  mesero_id uuid not null references public.perfiles (id),
  estado public.estado_cuenta not null default 'abierta',
  abierta_en timestamptz not null default now(),
  cerrada_en timestamptz,
  cerrada_por uuid references public.perfiles (id),
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  propina numeric(10, 2) not null default 0 check (propina >= 0),
  total numeric(10, 2) not null default 0 check (total >= 0),
  constraint cuentas_tipo_valido check (
    (tipo = 'mesa' and mesa_id is not null and personas between 1 and 20 and cliente_nombre is null)
    or (tipo = 'llevar' and mesa_id is null and personas is null and char_length(cliente_nombre) between 1 and 40)
  )
);

create unique index cuentas_una_abierta_por_mesa on public.cuentas (mesa_id) where estado = 'abierta' and mesa_id is not null;
create index cuentas_estado_idx on public.cuentas (estado, abierta_en);
create index cuentas_cerrada_en_idx on public.cuentas (cerrada_en) where estado = 'cerrada';

create table public.rondas (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas (id) on delete cascade,
  numero smallint not null check (numero > 0),
  estado public.estado_ronda not null default 'pendiente',
  enviada_por uuid not null references public.perfiles (id),
  enviada_en timestamptz not null default now(),
  iniciada_en timestamptz,
  lista_en timestamptz,
  entregada_en timestamptz,
  unique (cuenta_id, numero)
);

create index rondas_estado_idx on public.rondas (estado, enviada_en);

create table public.partidas (
  id uuid primary key default gen_random_uuid(),
  ronda_id uuid not null references public.rondas (id) on delete cascade,
  producto_id text references public.productos (id) on delete set null,
  nombre text not null,
  cantidad smallint not null check (cantidad between 1 and 20),
  precio_unitario numeric(10, 2) not null check (precio_unitario >= 0),
  opcion_ids text[] not null default '{}',
  opciones text[] not null default '{}',
  nota text check (char_length(nota) <= 120),
  estado public.estado_partida not null default 'activa'
);

create index partidas_ronda_idx on public.partidas (ronda_id);

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas (id) on delete cascade,
  metodo public.metodo_pago not null,
  monto numeric(10, 2) not null check (monto > 0),
  propina numeric(10, 2) not null default 0 check (propina >= 0),
  registrado_por uuid not null references public.perfiles (id),
  registrado_en timestamptz not null default now()
);

create index pagos_cuenta_idx on public.pagos (cuenta_id);

create table public.avisos (
  id uuid primary key default gen_random_uuid(),
  mesa_id text not null references public.mesas (id),
  tipo public.tipo_aviso not null,
  estado public.estado_aviso not null default 'pendiente',
  creado_en timestamptz not null default now(),
  atendido_en timestamptz,
  atendido_por uuid references public.perfiles (id)
);

create index avisos_limite_idx on public.avisos (mesa_id, tipo, creado_en desc);
create index avisos_pendientes_idx on public.avisos (estado, creado_en) where estado = 'pendiente';