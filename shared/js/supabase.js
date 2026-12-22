import { CONFIG } from './config.js';
import { ErrorApp, MENSAJES } from './errores.js';

const URL_LIBRERIA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';

let promesaCliente = null;

async function crearCliente() {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_PUBLISHABLE_KEY) throw new ErrorApp('FUENTE_NO_DISPONIBLE');
  const { createClient } = await import(URL_LIBRERIA);
  return createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      storage: window.sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

export function obtenerCliente() {
  promesaCliente ??= crearCliente().catch((error) => {
    promesaCliente = null;
    throw error instanceof ErrorApp ? error : new ErrorApp(navigator.onLine ? 'CARGA' : 'RED');
  });
  return promesaCliente;
}

function detalleError(codigo, error) {
  if (codigo === 'LIMITE') {
    const restanteSeg = Number.parseInt(error.details ?? '', 10);
    return Number.isFinite(restanteSeg) ? { restanteSeg } : {};
  }
  return {};
}

/**
 * @param {{ message?: string, details?: string|null, code?: string }} error
 * @param {keyof typeof MENSAJES} respaldo
 * @returns {ErrorApp}
 */
export function aErrorSupabase(error, respaldo = 'DESCONOCIDO') {
  if (!navigator.onLine) return new ErrorApp('RED');
  const codigo = error?.message;
  if (codigo && Object.hasOwn(MENSAJES, codigo)) return new ErrorApp(codigo, detalleError(codigo, error));
  console.error(error);
  return new ErrorApp(respaldo);
}

/**
 * @param {string} nombre
 * @param {Record<string, unknown>} [parametros]
 * @param {keyof typeof MENSAJES} [respaldo]
 */
export async function llamarRpc(nombre, parametros = {}, respaldo = 'CARGA') {
  const cliente = await obtenerCliente();
  let respuesta;
  try {
    respuesta = await cliente.rpc(nombre, parametros);
  } catch {
    throw new ErrorApp(navigator.onLine ? respaldo : 'RED');
  }
  if (respuesta.error) throw aErrorSupabase(respuesta.error, respaldo);
  return respuesta.data;
}