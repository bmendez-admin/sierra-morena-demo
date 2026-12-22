import { usaMocks } from './api/fuente.js';
import { suscribirAlmacen } from './mocks/almacen.mock.js';

export function escucharCambios(alCambiar) {
  if (!usaMocks()) return () => {};
  let pendiente = null;
  return suscribirAlmacen(() => {
    window.clearTimeout(pendiente);
    pendiente = window.setTimeout(alCambiar, 80);
  });
}