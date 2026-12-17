import { CONFIG } from '../config.js';

const formatoMoneda = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatoHora = new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: CONFIG.ZONA_HORARIA,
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

export function formatearHora(fechaIso) {
  const fecha = new Date(fechaIso);
  return Number.isNaN(fecha.getTime()) ? '' : formatoHora.format(fecha);
}

export function tiempoTranscurrido(fechaIso, ahora = Date.now()) {
  const minutos = Math.max(0, Math.floor((ahora - Date.parse(fechaIso)) / 60000));
  if (!Number.isFinite(minutos)) return '';
  if (minutos < 1) return 'ahora';
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)} h ${String(minutos % 60).padStart(2, '0')} min`;
}

function plural(palabra) {
  const texto = palabra.toLowerCase();
  if (texto.endsWith('ón')) return `${texto.slice(0, -2)}ones`;
  if (/[aeiouáéíóú]$/.test(texto)) return `${texto}s`;
  return `${texto}es`;
}

function unirOpciones(nombres) {
  const lista = nombres.map((nombre, indice) => (indice === 0 ? nombre : nombre.toLowerCase()));
  if (lista.length <= 1) return lista.join('');
  return `${lista.slice(0, -1).join(', ')} o ${lista.at(-1)}`;
}

export function resumenOpciones(producto) {
  const partes = producto.grupos
    .filter((grupo) => grupo.requerido && grupo.opciones.length > 0)
    .map((grupo) =>
      grupo.opciones.length <= 3
        ? unirOpciones(grupo.opciones.map((opcion) => opcion.nombre))
        : `${grupo.opciones.length} ${plural(grupo.nombre)}`,
    );
  return partes.length > 0 ? partes.join(' · ') : producto.descripcion;
}