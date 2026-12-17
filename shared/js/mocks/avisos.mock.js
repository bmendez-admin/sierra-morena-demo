import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import { esperar, resolverMesa } from './catalogo.mock.js';

const TIPOS = new Set(['llamar_mesero', 'pedir_cuenta']);
const ultimos = new Map();

export async function crearAviso(token, tipo) {
  if (!TIPOS.has(tipo)) throw new ErrorApp('DATOS');
  await esperar();
  if (!navigator.onLine) throw new ErrorApp('RED');
  const mesa = await resolverMesa(token);
  if (!mesa) throw new ErrorApp('MESA_INVALIDA');
  const clave = `${token}:${tipo}`;
  const ahora = Date.now();
  const esperaMs = CONFIG.AVISO_ESPERA_SEG * 1000;
  const anterior = ultimos.get(clave);
  if (anterior && ahora - anterior < esperaMs) {
    throw new ErrorApp('LIMITE', { restanteSeg: Math.ceil((esperaMs - (ahora - anterior)) / 1000) });
  }
  ultimos.set(clave, ahora);
  return { id: `aviso-${ahora}`, mesa_numero: mesa.numero, tipo, creado_en: new Date(ahora).toISOString() };
}