import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import { normalizarMenu } from '../datos/normalizar-menu.js';

const PATRON_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cache = new Map();

export function esperar(ms = CONFIG.MOCK_LATENCIA_MS) {
  return new Promise((resolver) => window.setTimeout(resolver, ms));
}

async function leerJSON(ruta) {
  if (!cache.has(ruta)) {
    const peticion = fetch(new URL(ruta, CONFIG.RUTA_DATOS), { cache: 'no-store' })
      .then((respuesta) => {
        if (!respuesta.ok) throw new ErrorApp('CARGA', { estado: respuesta.status, ruta });
        return respuesta.json();
      })
      .catch((error) => {
        cache.delete(ruta);
        throw error instanceof ErrorApp ? error : new ErrorApp(navigator.onLine ? 'CARGA' : 'RED', { ruta });
      });
    cache.set(ruta, peticion);
  }
  return cache.get(ruta);
}

export async function obtenerMenu() {
  await esperar();
  const fuente = await leerJSON('menu.json');
  return normalizarMenu(fuente);
}

export async function obtenerNegocio() {
  await esperar();
  return leerJSON('negocio.json');
}

export async function resolverMesa(token) {
  if (typeof token !== 'string' || !PATRON_TOKEN.test(token)) return null;
  const { mesas } = await leerJSON('demo/mesas.json');
  const mesa = mesas.find((registro) => registro.token_qr === token.toLowerCase());
  return mesa ? { numero: mesa.numero } : null;
}

export async function listarMesasDemo() {
  const { mesas } = await leerJSON('demo/mesas.json');
  return mesas.map(({ numero, token_qr }) => ({ numero, token_qr }));
}