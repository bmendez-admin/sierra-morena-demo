import { elegirFuente } from './fuente.js';
import * as mock from '../mocks/avisos.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  return elegirFuente('avisos', FUENTES);
}

/** @returns {Promise<import('../types.js').Aviso>} */
export async function crearAviso(token, tipo) {
  return fuente().crearAviso(token, tipo);
}

/** @returns {Promise<import('../types.js').Aviso[]>} */
export async function listarAvisosPendientes() {
  return fuente().listarAvisosPendientes();
}

/** @returns {Promise<void>} */
export async function atenderAviso(avisoId) {
  return fuente().atenderAviso(avisoId);
}