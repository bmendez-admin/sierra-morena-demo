import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/avisos.mock.js';

const FUENTES = Object.freeze({ mock });

/** @returns {Promise<import('../types.js').Aviso>} */
export function crearAviso(token, tipo) {
  const fuente = FUENTES[CONFIG.FUENTE_DATOS];
  if (!fuente) return Promise.reject(new ErrorApp('FUENTE_NO_DISPONIBLE'));
  return fuente.crearAviso(token, tipo);
}