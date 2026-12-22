import { cerrarSesion, sesionActual } from '../../shared/js/api/auth.js';
import { cambiarEstadoRonda, listarTickets } from '../../shared/js/api/cocina.js';
import { CONFIG } from '../../shared/js/config.js';
import { aErrorApp } from '../../shared/js/errores.js';
import { escucharCambios } from '../../shared/js/realtime.js';
import { ejecutarConBoton } from '../../shared/js/ui/boton.js';
import { prepararLogin, rolPermitido } from '../../shared/js/ui/login.js';
import { icono, vaciar } from '../../shared/js/utils/dom.js';
import { mostrarToast } from '../../shared/js/utils/toast.js';
import { desbloquearAudio, guardarSilencio, leerSilencio, sonarAviso } from './sonido.js';
import { AVANCE, TEXTO_ESTADO, actualizarTiempos, renderSelector, renderTablero, renderTableroCargando } from './tickets.js';

const ROLES = Object.freeze(['cocina', 'dueno']);
const INTERVALO_TIEMPOS_MS = 15000;
const DURACION_NUEVO_MS = 10000;

const nodos = {
  vistaSesion: document.getElementById('vista-sesion'),
  formulario: document.getElementById('formulario-sesion'),
  vistaApp: document.getElementById('vista-app'),
  usuario: document.getElementById('usuario-actual'),
  sonido: document.getElementById('boton-sonido'),
  salir: document.getElementById('boton-salir'),
  selector: document.getElementById('selector-columna'),
  tablero: document.getElementById('tablero'),
};

const estado = {
  tickets: [],
  conocidos: null,
  nuevos: new Map(),
  columna: 'pendiente',
  silencio: leerSilencio(),
};

let detenerCambios = null;
let relojRefresco = null;
let relojTiempos = null;
let turnoRefresco = 0;

function nuevosVigentes() {
  const ahora = Date.now();
  for (const [id, hasta] of estado.nuevos) if (hasta <= ahora) estado.nuevos.delete(id);
  return new Set(estado.nuevos.keys());
}

function renderTodo() {
  nodos.vistaApp.dataset.columna = estado.columna;
  renderSelector(nodos.selector, estado.tickets, estado.columna, elegirColumna);
  renderTablero(nodos.tablero, estado.tickets, nuevosVigentes(), avanzar);
}

function elegirColumna(columna) {
  estado.columna = columna;
  renderTodo();
}

function pintarSonido() {
  vaciar(nodos.sonido);
  nodos.sonido.append(icono(estado.silencio ? 'silencio' : 'sonido', { tamano: 18 }));
  nodos.sonido.setAttribute('aria-pressed', String(estado.silencio));
  nodos.sonido.setAttribute('aria-label', estado.silencio ? 'Activar sonido de pedidos nuevos' : 'Silenciar pedidos nuevos');
}

function registrarNuevos(tickets) {
  const ids = new Set(tickets.map((ticket) => ticket.ronda_id));
  if (estado.conocidos) {
    const llegaron = tickets.filter((ticket) => ticket.estado === 'pendiente' && !estado.conocidos.has(ticket.ronda_id));
    for (const ticket of llegaron) estado.nuevos.set(ticket.ronda_id, Date.now() + DURACION_NUEVO_MS);
    if (llegaron.length > 0 && !estado.silencio) sonarAviso();
  }
  estado.conocidos = ids;
}

function manejarError(error) {
  const fallo = aErrorApp(error);
  if (fallo.codigo === 'NO_AUTORIZADO') {
    salir(fallo.message);
    return;
  }
  mostrarToast(fallo.message, { tipo: 'error', duracion: 5000 });
  if (fallo.codigo === 'RONDA_NO_DISPONIBLE') refrescar();
}

async function refrescar() {
  const turno = ++turnoRefresco;
  try {
    const tickets = await listarTickets();
    if (turno !== turnoRefresco) return;
    registrarNuevos(tickets);
    estado.tickets = tickets;
    renderTodo();
  } catch (error) {
    if (turno !== turnoRefresco) return;
    manejarError(error);
  }
}

async function cambiarYAvisar(ticket, estadoNuevo, boton) {
  const actualizado = await ejecutarConBoton(boton, () => cambiarEstadoRonda(ticket.ronda_id, estadoNuevo), manejarError);
  if (!actualizado) return null;
  await refrescar();
  return actualizado;
}

async function avanzar(ticket, boton) {
  const avance = AVANCE[ticket.estado];
  if (!avance) return;
  const anterior = ticket.estado;
  const actualizado = await cambiarYAvisar(ticket, avance.siguiente, boton);
  if (!actualizado) return;
  mostrarToast(`${actualizado.etiqueta} · Ronda ${actualizado.numero_ronda} ${TEXTO_ESTADO[actualizado.estado]}.`, {
    duracion: CONFIG.COCINA_DESHACER_SEG * 1000,
    accion: {
      texto: 'Deshacer',
      alTocar: async () => {
        const regresado = await cambiarYAvisar(actualizado, anterior, null);
        if (regresado) mostrarToast(`Ronda ${regresado.numero_ronda} regresó a ${TEXTO_ESTADO[regresado.estado]}.`, { duracion: 2000 });
      },
    },
  });
}

function mostrarLogin() {
  nodos.vistaApp.hidden = true;
  nodos.vistaSesion.hidden = false;
  nodos.formulario.elements.namedItem('correo').focus();
}

async function entrar(sesion) {
  nodos.vistaSesion.hidden = true;
  nodos.vistaApp.hidden = false;
  nodos.usuario.textContent = sesion.nombre;
  pintarSonido();
  renderTableroCargando(nodos.tablero);
  await refrescar();
  detenerCambios = escucharCambios(refrescar);
  relojRefresco = window.setInterval(refrescar, CONFIG.INTERVALO_REFRESCO_MS);
  relojTiempos = window.setInterval(() => actualizarTiempos(nodos.tablero, estado.tickets), INTERVALO_TIEMPOS_MS);
}

async function salir(mensaje = null) {
  detenerCambios?.();
  detenerCambios = null;
  window.clearInterval(relojRefresco);
  window.clearInterval(relojTiempos);
  estado.tickets = [];
  estado.conocidos = null;
  estado.nuevos.clear();
  await cerrarSesion();
  mostrarLogin();
  if (mensaje) nodos.formulario.querySelector('#sesion-error').textContent = mensaje;
}

document.addEventListener('pointerdown', desbloquearAudio, { passive: true });
document.addEventListener('keydown', desbloquearAudio);

nodos.sonido.addEventListener('click', () => {
  estado.silencio = !estado.silencio;
  guardarSilencio(estado.silencio);
  pintarSonido();
  if (!estado.silencio) sonarAviso();
});

nodos.salir.addEventListener('click', () => salir());
prepararLogin(nodos.formulario, { roles: ROLES, sinAcceso: 'Este usuario no tiene acceso a la cocina.', alEntrar: entrar });

const sesion = sesionActual();
if (rolPermitido(sesion, ROLES)) entrar(sesion);
else mostrarLogin();