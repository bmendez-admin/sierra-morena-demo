import { ErrorApp } from '../errores.js';
import { leerAlmacen, modificarAlmacen } from './almacen.mock.js';
import { requerirRol } from './auth.mock.js';
import { esperar } from './catalogo.mock.js';

const ROLES = Object.freeze(['cocina', 'dueno']);
const VISIBLES = new Set(['pendiente', 'en_preparacion', 'lista']);
const TRANSICIONES = Object.freeze({
  pendiente: Object.freeze(['en_preparacion']),
  en_preparacion: Object.freeze(['lista', 'pendiente']),
  lista: Object.freeze(['en_preparacion']),
});
function etiquetaCuenta(cuenta) {
  return cuenta.tipo === 'mesa' ? `Mesa ${cuenta.mesa_numero}` : `Para llevar · ${cuenta.cliente_nombre}`;
}

function aTicket(cuenta, ronda) {
  return structuredClone({
    ronda_id: ronda.id,
    cuenta_tipo: cuenta.tipo,
    etiqueta: etiquetaCuenta(cuenta),
    mesero: cuenta.mesero,
    personas: cuenta.personas,
    numero_ronda: ronda.numero,
    estado: ronda.estado,
    enviada_en: ronda.enviada_en,
    iniciada_en: ronda.iniciada_en,
    lista_en: ronda.lista_en,
    partidas: ronda.partidas.filter((partida) => partida.estado === 'activa'),
  });
}

export async function listarTickets() {
  requerirRol(ROLES);
  await esperar(120);
  return leerAlmacen()
    .cuentas.filter((cuenta) => cuenta.estado !== 'cancelada')
    .flatMap((cuenta) => cuenta.rondas.filter((ronda) => VISIBLES.has(ronda.estado)).map((ronda) => aTicket(cuenta, ronda)))
    .sort((a, b) => a.enviada_en.localeCompare(b.enviada_en));
}

export async function cambiarEstadoRonda(rondaId, estadoNuevo) {
  requerirRol(ROLES);
  if (typeof rondaId !== 'string' || !VISIBLES.has(estadoNuevo)) throw new ErrorApp('DATOS');
  await esperar(200);
  return modificarAlmacen((estado) => {
    const cuenta = estado.cuentas.find((registro) => registro.estado !== 'cancelada' && registro.rondas.some((ronda) => ronda.id === rondaId));
    const ronda = cuenta?.rondas.find((registro) => registro.id === rondaId);
    if (!ronda || !TRANSICIONES[ronda.estado]?.includes(estadoNuevo)) throw new ErrorApp('RONDA_NO_DISPONIBLE');
    const ahora = new Date().toISOString();
    const anterior = ronda.estado;
    ronda.estado = estadoNuevo;
    if (estadoNuevo === 'pendiente') {
      ronda.iniciada_en = null;
      ronda.lista_en = null;
    }
    if (estadoNuevo === 'en_preparacion') {
      if (anterior === 'pendiente') ronda.iniciada_en = ahora;
      ronda.lista_en = null;
    }
    if (estadoNuevo === 'lista') ronda.lista_en = ahora;
    return aTicket(cuenta, ronda);
  });
}