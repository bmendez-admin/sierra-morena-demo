import { ErrorApp } from '../errores.js';
import { esperar, leerJSON } from './catalogo.mock.js';

const CLAVE_SESION = 'sierra-morena:sesion';

export function sesionActual() {
  try {
    const texto = window.sessionStorage.getItem(CLAVE_SESION);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function requerirRol(roles) {
  const sesion = sesionActual();
  if (!sesion || !roles.includes(sesion.rol)) throw new ErrorApp('NO_AUTORIZADO');
  return sesion;
}

export async function iniciarSesion(correo, contrasena) {
  await esperar();
  const { contrasena_demo: contrasenaDemo, usuarios } = await leerJSON('demo/usuarios.json');
  const correoLimpio = String(correo ?? '').trim().toLowerCase();
  const usuario = usuarios.find((registro) => registro.correo === correoLimpio);
  if (!usuario || contrasena !== contrasenaDemo) throw new ErrorApp('CREDENCIALES');
  const sesion = { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol };
  try {
    window.sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  } catch {
    throw new ErrorApp('DESCONOCIDO');
  }
  return sesion;
}

export async function cerrarSesion() {
  try {
    window.sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    return;
  }
}