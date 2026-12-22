import { crear, icono } from './dom.js';

let region = null;

function obtenerRegion() {
  if (region?.isConnected) return region;
  region = crear('div', { clase: 'toasts', attrs: { role: 'status', 'aria-live': 'polite' } });
  document.body.append(region);
  return region;
}

function retirar(toast) {
  if (!toast.isConnected || toast.classList.contains('toast--saliendo')) return;
  toast.classList.add('toast--saliendo');
  toast.addEventListener('animationend', () => toast.remove(), { once: true });
  window.setTimeout(() => toast.remove(), 400);
}

/**
 * @param {string} mensaje
 * @param {{ tipo?: 'exito'|'error', duracion?: number, accion?: { texto: string, alTocar: () => void } }} [opciones]
 */
export function mostrarToast(mensaje, { tipo = 'exito', duracion = 3600, accion = null } = {}) {
  const toast = crear('div', { clase: `toast toast--${tipo}${accion ? ' toast--con-accion' : ''}` }, [
    icono(tipo === 'exito' ? 'check' : 'alerta', { tamano: 18 }),
    crear('span', { clase: 'toast__texto', texto: mensaje }),
  ]);
  if (accion) {
    toast.append(
      crear('button', {
        clase: 'toast__accion',
        texto: accion.texto,
        attrs: { type: 'button' },
        on: {
          click: () => {
            retirar(toast);
            accion.alTocar();
          },
        },
      }),
    );
  }
  obtenerRegion().append(toast);
  window.setTimeout(() => retirar(toast), duracion);
}