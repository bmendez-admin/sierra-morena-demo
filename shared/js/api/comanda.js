import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import * as mock from '../mocks/comanda.mock.js';

const FUENTES = Object.freeze({ mock });

function fuente() {
  const seleccionada = FUENTES[CONFIG.FUENTE_DATOS];
  if (!seleccionada) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  return seleccionada;
}

/** @returns {Promise<import('../types.js').MesaResumen[]>} */
export async function listarMesas() {
  return fuente().listarMesas();
}

/** @returns {Promise<import('../types.js').ParaLlevarResumen[]>} */
export async function listarParaLlevar() {
  return fuente().listarParaLlevar();
}

/** @returns {Promise<import('../types.js').Cuenta>} */
export async function obtenerCuenta(cuentaId) {
  return fuente().obtenerCuenta(cuentaId);
}

/** @returns {Promise<import('../types.js').Cuenta>} */
export async function abrirCuenta(mesaId, personas) {
  return fuente().abrirCuenta(mesaId, personas);
}

/** @returns {Promise<import('../types.js').Cuenta>} */
export async function abrirParaLlevar(clienteNombre) {
  return fuente().abrirParaLlevar(clienteNombre);
}

/**
 * @param {string} cuentaId
 * @param {import('../types.js').PartidaNueva[]} partidas
 * @returns {Promise<import('../types.js').Ronda>}
 */
export async function agregarRonda(cuentaId, partidas) {
  return fuente().agregarRonda(cuentaId, partidas);
}

/** @returns {Promise<import('../types.js').Cuenta>} */
export async function cerrarCuenta(cuentaId, { metodo, propina }) {
  return fuente().cerrarCuenta(cuentaId, { metodo, propina });
}

/** @returns {Promise<void>} */
export async function cancelarCuentaVacia(cuentaId) {
  return fuente().cancelarCuentaVacia(cuentaId);
}

/** @returns {Promise<void>} */
export async function liberarMesa(mesaId) {
  return fuente().liberarMesa(mesaId);
}

/** @returns {Promise<import('../types.js').Ronda>} */
export async function entregarRonda(rondaId) {
  return fuente().entregarRonda(rondaId);
}