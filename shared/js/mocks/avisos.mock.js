import { CONFIG } from '../config.js';
import { ErrorApp } from '../errores.js';
import { modificarAlmacen, leerAlmacen, nuevoId } from './almacen.mock.js';
import { requerirRol } from './auth.mock.js';
import { buscarMesaPorToken, esperar } from './catalogo.mock.js';

const TIPOS = new Set(['llamar_mesero', 'pedir_cuenta']);

export async function crearAviso(token, tipo) {
  if (!TIPOS.has(tipo)) throw new ErrorApp('DATOS');
  await esperar();
  if (!navigator.onLine) throw new ErrorApp('RED');
  const mesa = await buscarMesaPorToken(token);
  if (!mesa) throw new ErrorApp('MESA_INVALIDA');
  const ahora = Date.now();
  const esperaMs = CONFIG.AVISO_ESPERA_SEG * 1000;
  return modificarAlmacen((estado) => {
    const anterior = estado.avisos
      .filter((aviso) => aviso.mesa_id === mesa.id && aviso.tipo === tipo)
      .map((aviso) => Date.parse(aviso.creado_en))
      .reduce((maximo, fecha) => Math.max(maximo, fecha), 0);
    if (ahora - anterior < esperaMs) {
      throw new ErrorApp('LIMITE', { restanteSeg: Math.ceil((esperaMs - (ahora - anterior)) / 1000) });
    }
    const aviso = {
      id: nuevoId('aviso'),
      mesa_id: mesa.id,
      mesa_numero: mesa.numero,
      tipo,
      estado: 'pendiente',
      creado_en: new Date(ahora).toISOString(),
      atendido_por: null,
    };
    estado.avisos.push(aviso);
    if (tipo === 'pedir_cuenta' && estado.mesas[mesa.id]?.estado === 'ocupada') {
      estado.mesas[mesa.id].estado = 'por_cobrar';
    }
    return { id: aviso.id, mesa_numero: aviso.mesa_numero, tipo, creado_en: aviso.creado_en };
  });
}

export async function listarAvisosPendientes() {
  requerirRol(['mesero', 'dueno']);
  await esperar(120);
  return leerAlmacen()
    .avisos.filter((aviso) => aviso.estado === 'pendiente')
    .sort((a, b) => a.creado_en.localeCompare(b.creado_en))
    .map(({ id, mesa_numero, tipo, creado_en }) => ({ id, mesa_numero, tipo, creado_en }));
}

export async function atenderAviso(avisoId) {
  const sesion = requerirRol(['mesero', 'dueno']);
  await esperar(200);
  modificarAlmacen((estado) => {
    const aviso = estado.avisos.find((registro) => registro.id === avisoId);
    if (!aviso) throw new ErrorApp('DATOS');
    aviso.estado = 'atendido';
    aviso.atendido_por = sesion.id;
  });
}