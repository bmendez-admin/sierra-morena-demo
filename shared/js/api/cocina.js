import { elegirFuente } from './fuente.js';
import * as mock from '../mocks/cocina.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  return elegirFuente('cocina', FUENTES);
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