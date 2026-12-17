import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/avisos.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  const seleccionada = FUENTES[CONFIG.FUENTE_DATOS];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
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