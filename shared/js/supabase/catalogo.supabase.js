import { llamarRpc } from '../supabase.js';

const PATRON_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function obtenerMenu() {
  return (await llamarRpc('obtener_menu')) ?? [];
}

export async function obtenerNegocio() {
  return llamarRpc('obtener_negocio');
}

export async function resolverMesa(token) {
  if (typeof token !== 'string' || !PATRON_TOKEN.test(token)) return null;
  return (await llamarRpc('resolver_mesa', { p_token: token.toLowerCase() })) ?? null;
}