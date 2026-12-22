import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';

/**
 * @template T
 * @param {'catalogo'|'avisos'|'auth'|'comanda'|'cocina'} dominio
 * @param {Readonly<Record<string, T>>} fuentes
 * @returns {T}
 */
export function elegirFuente(dominio, fuentes) {
  const seleccionada = fuentes[CONFIG.FUENTE_DATOS?.[dominio]];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
}

export function usaMocks() {
  return Object.values(CONFIG.FUENTE_DATOS ?? {}).includes('mock');
}