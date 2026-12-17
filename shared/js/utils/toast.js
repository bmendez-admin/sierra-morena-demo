import { crear, icono } from './dom.js';

let region = null;

function obtenerRegion() {
  if (region?.isConnected) return region;
  region = crear('div', { clase: 'toasts', attrs: { role: 'status', 'aria-live': 'polite' } });
  document.body.append(region);
  return region;
}

export function mostrarToast(mensaje, { tipo = 'exito', duracion = 3600 } = {}) {
  const toast = crear('div', { clase: `toast toast--${tipo}` }, [
    icono(tipo === 'exito' ? 'check' : 'alerta', { tamano: 18 }),
    crear('span', { texto: mensaje }),
  ]);
  obtenerRegion().append(toast);
  window.setTimeout(() => {
    toast.classList.add('toast--saliendo');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    window.setTimeout(() => toast.remove(), 400);
  }, duracion);
}