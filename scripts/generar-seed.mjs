import { readFile, writeFile } from 'node:fs/promises';
import { normalizarMenu } from '../shared/js/datos/normalizar-menu.js';

const RAIZ = new URL('../', import.meta.url);
const SALIDA_CATALOGO = new URL('supabase/seed/catalogo.sql', RAIZ);
const SALIDA_PERFILES = new URL('supabase/seed/perfiles.sql', RAIZ);
const PATRON_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES = new Set(['dueno', 'mesero', 'cocina']);

async function leerJSON(ruta) {
  return JSON.parse(await readFile(new URL(ruta, RAIZ), 'utf8'));
}

function texto(valor) {
  if (valor === null || valor === undefined) return 'null';
  return `'${String(valor).replaceAll("'", "''")}'`;
}

function numero(valor) {
  const cifra = Number(valor);
  if (!Number.isFinite(cifra)) throw new Error(`Número inválido: ${valor}`);
  return String(cifra);
}

function booleano(valor) {
  return valor ? 'true' : 'false';
}

function lista(valores) {
  return valores.length > 0 ? valores.map(texto).join(', ') : "''";
}

function filas(registros) {
  return registros.map((columnas) => `  (${columnas.join(', ')})`).join(',\n');
}

function upsert(tabla, columnas, registros, conflicto = 'id') {
  if (registros.length === 0) return '';
  const actualizar = columnas.filter((columna) => columna !== conflicto).map((columna) => `${columna} = excluded.${columna}`).join(', ');
  return `insert into public.${tabla} (${columnas.join(', ')}) values\n${filas(registros)}\non conflict (${conflicto}) do update set ${actualizar};\n`;
}

function sqlCatalogo(menu, negocio, mesas) {
  const categorias = menu.map((categoria) => [texto(categoria.id), texto(categoria.nombre), numero(categoria.orden), 'true']);
  const productos = menu.flatMap((categoria) => categoria.productos);
  const grupos = productos.flatMap((producto) => producto.grupos.map((grupo) => ({ ...grupo, producto_id: producto.id })));
  const opciones = grupos.flatMap((grupo) => grupo.opciones.map((opcion) => ({ ...opcion, grupo_id: grupo.id })));

  for (const mesa of mesas) {
    if (!Number.isInteger(mesa.numero) || mesa.numero < 1 || !PATRON_TOKEN.test(mesa.token_qr)) {
      throw new Error(`Mesa inválida en mesas.json: ${JSON.stringify(mesa)}`);
    }
  }
  if (!negocio?.nombre) throw new Error('negocio.json necesita nombre');

  return [
    '-- Archivo generado por scripts/generar-seed.mjs. No editar a mano: edita data/*.json y vuelve a generar.',
    'begin;',
    '',
    upsert('negocio', ['id', 'nombre', 'horario', 'telefono', 'whatsapp', 'direccion', 'redes', 'url_resenas'], [[
      '1',
      texto(negocio.nombre),
      texto(negocio.horario),
      texto(negocio.telefono),
      texto(negocio.whatsapp),
      texto(negocio.direccion),
      `${texto(JSON.stringify(negocio.redes ?? []))}::jsonb`,
      texto(negocio.url_resenas),
    ]]),
    upsert('categorias', ['id', 'nombre', 'orden', 'activa'], categorias),
    `update public.categorias set activa = false where id not in (${lista(menu.map((categoria) => categoria.id))});\n`,
    upsert(
      'productos',
      ['id', 'categoria_id', 'nombre', 'descripcion', 'precio_base', 'unidad', 'foto_url', 'etiqueta', 'disponible', 'activo', 'orden'],
      productos.map((producto) => [
        texto(producto.id),
        texto(producto.categoria_id),
        texto(producto.nombre),
        texto(producto.descripcion),
        numero(producto.precio_base),
        texto(producto.unidad),
        texto(producto.foto_url),
        texto(producto.etiqueta),
        booleano(producto.disponible),
        'true',
        numero(producto.orden),
      ]),
    ),
    `update public.productos set activo = false where id not in (${lista(productos.map((producto) => producto.id))});\n`,
    `delete from public.grupos_opciones where id not in (${lista(grupos.map((grupo) => grupo.id))});\n`,
    upsert(
      'grupos_opciones',
      ['id', 'producto_id', 'nombre', 'seleccion', 'requerido', 'orden'],
      grupos.map((grupo) => [texto(grupo.id), texto(grupo.producto_id), texto(grupo.nombre), texto(grupo.seleccion), booleano(grupo.requerido), numero(grupo.orden)]),
    ),
    `delete from public.opciones where id not in (${lista(opciones.map((opcion) => opcion.id))});\n`,
    upsert(
      'opciones',
      ['id', 'grupo_id', 'nombre', 'precio_extra', 'disponible', 'orden'],
      opciones.map((opcion) => [texto(opcion.id), texto(opcion.grupo_id), texto(opcion.nombre), numero(opcion.precio_extra), booleano(opcion.disponible), numero(opcion.orden)]),
    ),
    upsert(
      'mesas',
      ['id', 'numero', 'token_qr', 'activa'],
      mesas.map((mesa) => [texto(`mesa-${mesa.numero}`), numero(mesa.numero), `${texto(mesa.token_qr.toLowerCase())}::uuid`, 'true']),
    ),
    `update public.mesas set activa = false where id not in (${lista(mesas.map((mesa) => `mesa-${mesa.numero}`))});\n`,
    'commit;',
    '',
  ].join('\n');
}

function sqlPerfiles(usuarios) {
  for (const usuario of usuarios) {
    if (!usuario.correo || !usuario.nombre || !ROLES.has(usuario.rol)) throw new Error(`Usuario inválido: ${JSON.stringify(usuario)}`);
  }
  const valores = usuarios.map((usuario) => `  (${texto(usuario.correo.toLowerCase())}, ${texto(usuario.nombre)}, ${texto(usuario.rol)})`).join(',\n');
  return [
    '-- Archivo generado por scripts/generar-seed.mjs. Ejecutar después de crear los usuarios en Authentication → Users.',
    'insert into public.perfiles (id, nombre, rol)',
    'select u.id, d.nombre, d.rol::public.rol_personal',
    'from (values',
    valores,
    ') as d (correo, nombre, rol)',
    'join auth.users u on lower(u.email) = d.correo',
    'on conflict (id) do update set nombre = excluded.nombre, rol = excluded.rol, activo = true;',
    '',
    'select d.correo, p.rol as rol_asignado',
    'from (values',
    valores,
    ') as d (correo, nombre, rol)',
    'left join auth.users u on lower(u.email) = d.correo',
    'left join public.perfiles p on p.id = u.id',
    'order by d.correo;',
    '',
  ].join('\n');
}

const [menuFuente, negocio, { mesas }, { usuarios }] = await Promise.all([
  leerJSON('data/menu.json'),
  leerJSON('data/negocio.json'),
  leerJSON('data/demo/mesas.json'),
  leerJSON('data/demo/usuarios.json'),
]);

const menu = normalizarMenu(menuFuente);
await writeFile(SALIDA_CATALOGO, sqlCatalogo(menu, negocio, mesas), 'utf8');
await writeFile(SALIDA_PERFILES, sqlPerfiles(usuarios), 'utf8');

const productos = menu.flatMap((categoria) => categoria.productos);
console.log(`catalogo.sql: ${menu.length} categorías, ${productos.length} platillos, ${mesas.length} mesas.`);
console.log(`perfiles.sql: ${usuarios.length} usuarios.`);