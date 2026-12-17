import { cerrarSesion, iniciarSesion } from '../../shared/js/api/auth.js';
import { aErrorApp } from '../../shared/js/errores.js';

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES_PERMITIDOS = Object.freeze(['mesero', 'dueno']);

export function rolPermitido(sesion) {
  return Boolean(sesion && ROLES_PERMITIDOS.includes(sesion.rol));
}

export function prepararLogin(formulario, alEntrar) {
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
      if (!rolPermitido(sesion)) {
        await cerrarSesion();
        mostrarError('Este usuario no tiene acceso a la comanda.');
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