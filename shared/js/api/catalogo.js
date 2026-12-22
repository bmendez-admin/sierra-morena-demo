import { elegirFuente } from './fuente.js';
import * as mock from '../mocks/catalogo.mock.js';
import * as supabase from '../supabase/catalogo.supabase.js';

const FUENTES = Object.freeze({ mock, supabase });

function fuente() {
  return elegirFuente('catalogo', FUENTES);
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