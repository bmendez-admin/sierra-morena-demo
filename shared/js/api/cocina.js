import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/cocina.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  const seleccionada = FUENTES[CONFIG.FUENTE_DATOS];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
}

/** @returns {Promise<import('../types.js').TicketCocina[]>} */
export async function listarTickets() {
  return fuente().listarTickets();
}

/**
 * @param {string} rondaId
 * @param {'pendiente'|'en_preparacion'|'lista'} estado
 * @returns {Promise<import('../types.js').TicketCocina>}
 */
export async function cambiarEstadoRonda(rondaId, estado) {
  return fuente().cambiarEstadoRonda(rondaId, estado);
}