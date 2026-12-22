import { elegirFuente } from './fuente.js';
import * as mock from '../mocks/auth.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  return elegirFuente('auth', FUENTES);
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