import { cerrarSesion, iniciarSesion } from '../api/auth.js';
import { aErrorApp } from '../errores.js';

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @param {import('../types.js').Sesion|null} sesion
 * @param {readonly import('../types.js').Rol[]} roles
 * @returns {boolean}
 */
export function rolPermitido(sesion, roles) {
  return Boolean(sesion && roles.includes(sesion.rol));
}

/**
 * @param {HTMLFormElement} formulario
 * @param {{ roles: readonly import('../types.js').Rol[], sinAcceso: string, alEntrar: (sesion: import('../types.js').Sesion) => void }} opciones
 */
export function prepararLogin(formulario, { roles, sinAcceso, alEntrar }) {
  const correo = formulario.elements.namedItem('correo');
  const contrasena = formulario.elements.namedItem('contrasena');
  const error = formulario.querySelector('#sesion-error');
  const boton = formulario.querySelector('#sesion-enviar');
  let enviando = false;

  const mostrarError = (mensaje, campo = null) => {
    error.textContent = mensaje;
    correo.setAttribute('aria-invalid', String(campo === correo));
    contrasena.setAttribute('aria-invalid', String(campo === contrasena));
    campo?.focus();
  };

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    if (!PATRON_CORREO.test(correo.value.trim())) return mostrarError('Escribe un correo válido.', correo);
    if (!contrasena.value) return mostrarError('Escribe tu contraseña.', contrasena);
    enviando = true;
    boton.disabled = true;
    boton.textContent = 'Entrando…';
    mostrarError('');
    try {
      const sesion = await iniciarSesion(correo.value, contrasena.value);
      if (!rolPermitido(sesion, roles)) {
        await cerrarSesion();
        mostrarError(sinAcceso);
        return;
      }
      contrasena.value = '';
      alEntrar(sesion);
    } catch (fallo) {
      mostrarError(aErrorApp(fallo).message, contrasena);
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = 'Entrar';
    }
  });
}