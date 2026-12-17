export const LIMITES = Object.freeze({
  CANTIDAD_MAX: 20,
  NOTA_MAX: 120,
  PARTIDAS_MAX: 50,
});

export function precioUnitario(producto, opciones) {
  return (Number(producto.precio_base) || 0) + opciones.reduce((suma, opcion) => suma + (Number(opcion.precio_extra) || 0), 0);
}

export function validarSeleccion(producto, opcionIds) {
  if (!producto) return { valida: false, motivo: 'DATOS' };
  if (!producto.disponible) return { valida: false, motivo: 'PRODUCTO_AGOTADO' };
  const ids = new Set(opcionIds);
  if (ids.size !== opcionIds.length) return { valida: false, motivo: 'DATOS' };
  const elegidas = [];
  const faltantes = [];
  for (const grupo of producto.grupos) {
    const delGrupo = grupo.opciones.filter((opcion) => ids.has(opcion.id));
    if (delGrupo.some((opcion) => !opcion.disponible)) return { valida: false, motivo: 'PRODUCTO_AGOTADO' };
    if (grupo.seleccion === 'unica' && delGrupo.length > 1) return { valida: false, motivo: 'DATOS' };
    if (grupo.requerido && delGrupo.length === 0) faltantes.push(grupo.nombre);
    elegidas.push(...delGrupo);
    for (const opcion of delGrupo) ids.delete(opcion.id);
  }
  if (ids.size > 0) return { valida: false, motivo: 'DATOS' };
  if (faltantes.length > 0) return { valida: false, motivo: 'FALTAN_OPCIONES', faltantes };
  return { valida: true, opciones: elegidas, precio_unitario: precioUnitario(producto, elegidas) };
}

export function normalizarNota(nota) {
  const texto = String(nota ?? '').trim().replace(/\s+/g, ' ');
  return texto ? texto.slice(0, LIMITES.NOTA_MAX) : null;
}

export function cantidadValida(cantidad) {
  return Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= LIMITES.CANTIDAD_MAX;
}