import { CONFIG } from './config.js';
import { suscribirAlmacen } from './mocks/almacen.mock.js';

export function escucharCambios(alCambiar) {
  if (CONFIG.FUENTE_DATOS !== 'mock') return () => {};
  let pendiente = null;
  return suscribirAlmacen(() => {
    window.clearTimeout(pendiente);
    pendiente = window.setTimeout(alCambiar, 80);
  });
}