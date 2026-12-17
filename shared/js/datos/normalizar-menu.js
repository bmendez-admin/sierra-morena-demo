const SELECCIONES = new Set(['unica', 'multiple']);

export function aClave(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(`menu.json inválido: ${mensaje}`);
}

function normalizarOpcion(entrada, orden, grupoId) {
  const opcion = typeof entrada === 'string' ? { nombre: entrada } : entrada;
  exigir(opcion?.nombre, `opción sin nombre en ${grupoId}`);
  const precioExtra = Number(opcion.precio_extra ?? 0);
  exigir(Number.isFinite(precioExtra) && precioExtra >= 0, `precio_extra inválido en ${grupoId}`);
  return {
    id: `${grupoId}.${opcion.clave ?? aClave(opcion.nombre)}`,
    nombre: opcion.nombre,
    precio_extra: precioExtra,
    disponible: opcion.disponible ?? true,
    orden,
  };
}

function normalizarGrupo(grupo, orden, productoId) {
  exigir(grupo?.clave && grupo?.nombre, `grupo sin clave o nombre en ${productoId}`);
  exigir(SELECCIONES.has(grupo.seleccion), `selección inválida en ${productoId}.${grupo.clave}`);
  const id = `${productoId}.${grupo.clave}`;
  return {
    id,
    nombre: grupo.nombre,
    seleccion: grupo.seleccion,
    requerido: Boolean(grupo.requerido),
    orden,
    opciones: (grupo.opciones ?? []).map((opcion, indice) => normalizarOpcion(opcion, indice, id)),
  };
}

function grupoIndicaciones(claves, catalogo, productoId, orden) {
  return normalizarGrupo(
    {
      clave: 'indicaciones',
      nombre: 'Indicaciones',
      seleccion: 'multiple',
      requerido: false,
      opciones: claves.map((clave) => {
        exigir(catalogo[clave], `indicación "${clave}" no existe (${productoId})`);
        return { clave, nombre: catalogo[clave] };
      }),
    },
    orden,
    productoId,
  );
}

function normalizarProducto(producto, orden, categoriaId, indicaciones) {
  exigir(producto?.clave && producto?.nombre, `producto sin clave o nombre en ${categoriaId}`);
  const precioBase = Number(producto.precio_base);
  exigir(Number.isFinite(precioBase) && precioBase >= 0, `precio_base inválido en ${producto.clave}`);
  const grupos = (producto.grupos ?? []).map((grupo, indice) => normalizarGrupo(grupo, indice, producto.clave));
  if (producto.indicaciones?.length) {
    grupos.push(grupoIndicaciones(producto.indicaciones, indicaciones, producto.clave, grupos.length));
  }
  return {
    id: producto.clave,
    categoria_id: categoriaId,
    nombre: producto.nombre,
    descripcion: producto.descripcion ?? null,
    precio_base: precioBase,
    unidad: producto.unidad ?? null,
    foto_url: producto.foto_url ?? null,
    etiqueta: producto.etiqueta ?? null,
    disponible: producto.disponible ?? true,
    orden,
    grupos,
  };
}

export function normalizarMenu(fuente) {
  exigir(Array.isArray(fuente?.categorias), 'falta la lista de categorías');
  const indicaciones = fuente.indicaciones ?? {};
  const claves = new Set();
  return fuente.categorias.map((categoria, indice) => {
    exigir(categoria?.clave && categoria?.nombre, `categoría ${indice + 1} sin clave o nombre`);
    const productos = (categoria.productos ?? []).map((producto, orden) => {
      exigir(!claves.has(producto.clave), `clave de producto repetida "${producto.clave}"`);
      claves.add(producto.clave);
      return normalizarProducto(producto, orden, categoria.clave, indicaciones);
    });
    return { id: categoria.clave, nombre: categoria.nombre, orden: indice, productos };
  });
}