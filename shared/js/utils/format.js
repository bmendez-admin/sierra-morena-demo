const formatoMoneda = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatearPrecio(valor) {
  return formatoMoneda.format(Number(valor) || 0);
}

function extremosGrupo(grupo) {
  const extras = grupo.opciones.map((opcion) => Number(opcion.precio_extra) || 0);
  if (extras.length === 0) return { minimo: 0, maximo: 0 };
  return { minimo: Math.min(...extras), maximo: Math.max(...extras) };
}

export function rangoPrecio(producto) {
  const base = Number(producto.precio_base) || 0;
  return producto.grupos
    .filter((grupo) => grupo.requerido && grupo.seleccion === 'unica')
    .reduce(
      (rango, grupo) => {
        const { minimo, maximo } = extremosGrupo(grupo);
        return { minimo: rango.minimo + minimo, maximo: rango.maximo + maximo };
      },
      { minimo: base, maximo: base },
    );
}

export function textoPrecio(producto) {
  const { minimo, maximo } = rangoPrecio(producto);
  return minimo === maximo ? formatearPrecio(minimo) : `desde ${formatearPrecio(minimo)}`;
}

export function precioOpcion(producto, grupo, opcion) {
  const { minimo } = rangoPrecio(producto);
  const { minimo: minimoGrupo } = extremosGrupo(grupo);
  return minimo + (Number(opcion.precio_extra) || 0) - minimoGrupo;
}

export function grupoVariaPrecio(grupo) {
  const { minimo, maximo } = extremosGrupo(grupo);
  return minimo !== maximo;
}