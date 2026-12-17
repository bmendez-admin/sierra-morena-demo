import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/auth.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  const seleccionada = FUENTES[CONFIG.FUENTE_DATOS];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
}

/** @returns {Promise<import('../types.js').Sesion>} */
export async function iniciarSesion(correo, contrasena) {
  return fuente().iniciarSesion(correo, contrasena);
}

/** @returns {Promise<void>} */
export async function cerrarSesion() {
  return fuente().cerrarSesion();
}

/** @returns {import('../types.js').Sesion|null} */
export function sesionActual() {
  return fuente().sesionActual();
}