import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/catalogo.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  const seleccionada = FUENTES[CONFIG.FUENTE_DATOS];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
}

/** @returns {Promise<import('../types.js').Categoria[]>} */
export function obtenerMenu() {
  return fuente().obtenerMenu();
}

/** @returns {Promise<import('../types.js').Negocio>} */
export function obtenerNegocio() {
  return fuente().obtenerNegocio();
}

/** @returns {Promise<import('../types.js').MesaPublica|null>} */
export function resolverMesa(token) {
  return fuente().resolverMesa(token);
}