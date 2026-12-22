import { cerrarSesion, sesionActual } from '../../shared/js/api/auth.js';
import { atenderAviso, listarAvisosPendientes } from '../../shared/js/api/avisos.js';
import { obtenerMenu } from '../../shared/js/api/catalogo.js';
import {
  abrirCuenta,
  abrirParaLlevar,
  agregarRonda,
  cancelarCuentaVacia,
  cerrarCuenta,
  entregarRonda,
  liberarMesa,
  listarMesas,
  listarParaLlevar,
  obtenerCuenta,
} from '../../shared/js/api/comanda.js';
import { CONFIG } from '../../shared/js/config.js';
import { aErrorApp } from '../../shared/js/errores.js';
import { escucharCambios } from '../../shared/js/realtime.js';
import { ejecutarConBoton } from '../../shared/js/ui/boton.js';
import { prepararLogin, rolPermitido } from '../../shared/js/ui/login.js';
import { abrirFormulario, confirmarAccion } from '../../shared/js/utils/dialogos.js';
import { crear } from '../../shared/js/utils/dom.js';
import { formatearPrecio } from '../../shared/js/utils/format.js';
import { mostrarToast } from '../../shared/js/utils/toast.js';
import { abrirSelectorProducto } from './captura.js';
import { abrirCierre } from './cierre.js';
import { crearPanelCuenta } from './cuenta.js';
import { renderPanelMesas, renderPanelMesasCargando } from './mesas.js';
import { aPartidasNuevas, agregarARonda, leerRonda, quitarDeRonda, vaciarRonda } from './ronda-local.js';

const ROLES = Object.freeze(['mesero', 'dueno']);

const nodos = {
  vistaSesion: document.getElementById('vista-sesion'),
  formulario: document.getElementById('formulario-sesion'),
  vistaApp: document.getElementById('vista-app'),
  usuario: document.getElementById('usuario-actual'),
  salir: document.getElementById('boton-salir'),
  panelMesas: document.getElementById('panel-mesas'),
  panelCuenta: document.getElementById('panel-cuenta'),
  dialogo: document.getElementById('dialogo'),
  hoja: document.getElementById('hoja'),
};

const estado = {
  menu: [],
  datos: { mesas: [], llevar: [], avisos: [] },
  seleccion: null,
  cuenta: null,
  cargandoCuenta: false,
};

let detenerCambios = null;
let listasPrevias = null;
let reloj = null;
let turnoRefresco = 0;

function mesaSeleccionada() {
  return estado.seleccion?.tipo === 'mesa' ? estado.datos.mesas.find((mesa) => mesa.id === estado.seleccion.id) ?? null : null;
}

function renderTodo() {
  renderPanelMesas(nodos.panelMesas, { ...estado.datos, seleccion: estado.seleccion }, acciones);
  panelCuenta.render({
    seleccion: estado.seleccion,
    mesa: mesaSeleccionada(),
    cuenta: estado.cuenta,
    menu: estado.menu,
    cargando: estado.cargandoCuenta,
  });
}

function manejarError(error) {
  const fallo = aErrorApp(error);
  if (fallo.codigo === 'NO_AUTORIZADO') {
    salir(fallo.message);
    return;
  }
  mostrarToast(fallo.message, { tipo: 'error', duracion: 5000 });
}

async function refrescar() {
  const turno = ++turnoRefresco;
  try {
    const [mesas, llevar, avisos] = await Promise.all([listarMesas(), listarParaLlevar(), listarAvisosPendientes()]);
    const seleccion = estado.seleccion;
    let cuentaId = null;
    if (seleccion?.tipo === 'mesa') cuentaId = mesas.find((mesa) => mesa.id === seleccion.id)?.cuenta_id ?? null;
    if (seleccion?.tipo === 'llevar') cuentaId = seleccion.id;
    const cuenta = cuentaId ? await obtenerCuenta(cuentaId) : null;
    if (turno !== turnoRefresco) return;
    avisarRondasListas(mesas, llevar);
    estado.datos = { mesas, llevar, avisos };
    estado.cuenta = cuenta;
    estado.cargandoCuenta = false;
    renderTodo();
  } catch (error) {
    if (turno !== turnoRefresco) return;
    estado.cargandoCuenta = false;
    manejarError(error);
  }
}

function avisarRondasListas(mesas, llevar) {
  const actuales = new Map([
    ...mesas.map((mesa) => [`mesa:${mesa.cuenta_id}`, { etiqueta: `Mesa ${mesa.numero}`, listas: mesa.rondas_listas }]),
    ...llevar.map((cuenta) => [`llevar:${cuenta.id}`, { etiqueta: `Para llevar · ${cuenta.cliente_nombre}`, listas: cuenta.rondas_listas }]),
  ]);
  if (listasPrevias) {
    for (const [clave, { etiqueta, listas }] of actuales) {
      if (listas > (listasPrevias.get(clave)?.listas ?? 0)) mostrarToast(`${etiqueta}: ronda lista para servir.`, { duracion: 5000 });
    }
  }
  listasPrevias = actuales;
}

function seleccionar(seleccion) {
  estado.seleccion = seleccion;
  estado.cuenta = null;
  estado.cargandoCuenta = true;
  nodos.vistaApp.dataset.vista = 'cuenta';
  renderTodo();
  refrescar();
}

function volver() {
  estado.seleccion = null;
  estado.cuenta = null;
  nodos.vistaApp.dataset.vista = 'mesas';
  renderTodo();
}

function conBoton(boton, tarea) {
  return ejecutarConBoton(boton, tarea, manejarError);
}

function campoTexto({ id, etiqueta, maximo, autocompletar = 'off' }) {
  const entrada = crear('input', {
    clase: 'campo__entrada',
    attrs: { id, name: id, type: 'text', maxlength: maximo, autocomplete: autocompletar, required: true },
  });
  const error = crear('p', { clase: 'campo__error', attrs: { 'aria-live': 'polite' } });
  return {
    nodo: crear('div', { clase: 'campo' }, [crear('label', { clase: 'campo__etiqueta', texto: etiqueta, attrs: { for: id } }), entrada, error]),
    entrada,
    error,
  };
}

function campoPersonas(inicial) {
  let personas = inicial;
  const salida = crear('output', { texto: personas, attrs: { id: 'personas-valor', 'aria-live': 'polite' } });
  const menos = crear('button', { texto: '−', attrs: { type: 'button', 'aria-label': 'Una persona menos' } });
  const mas = crear('button', { texto: '+', attrs: { type: 'button', 'aria-label': 'Una persona más' } });
  const pintar = () => {
    salida.textContent = String(personas);
    menos.disabled = personas <= 1;
    mas.disabled = personas >= 20;
  };
  menos.addEventListener('click', () => {
    personas = Math.max(1, personas - 1);
    pintar();
  });
  mas.addEventListener('click', () => {
    personas = Math.min(20, personas + 1);
    pintar();
  });
  pintar();
  return {
    nodo: crear('div', { clase: 'campo campo--centrado' }, [
      crear('span', { clase: 'campo__etiqueta', texto: 'Personas en la mesa' }),
      crear('div', { clase: 'contador contador--grande' }, [menos, salida, mas]),
    ]),
    valor: () => personas,
  };
}

const acciones = {
  elegirMesa: (mesa) => seleccionar({ tipo: 'mesa', id: mesa.id }),
  elegirLlevar: (cuenta) => seleccionar({ tipo: 'llevar', id: cuenta.id }),
  volver,

  async nuevoLlevar() {
    const campo = campoTexto({ id: 'llevar-nombre', etiqueta: 'Nombre del cliente', maximo: 40 });
    const nombre = await abrirFormulario(nodos.dialogo, {
      titulo: 'Nuevo pedido para llevar',
      campos: [campo.nodo],
      confirmar: 'Crear pedido',
      leer: () => {
        const valor = campo.entrada.value.trim();
        campo.entrada.setAttribute('aria-invalid', String(!valor));
        campo.error.textContent = valor ? '' : 'Escribe el nombre del cliente.';
        if (!valor) campo.entrada.focus();
        return valor || null;
      },
    });
    if (!nombre) return;
    const cuenta = await conBoton(null, () => abrirParaLlevar(nombre));
    if (cuenta) {
      mostrarToast(`Pedido para llevar de ${cuenta.cliente_nombre} creado.`);
      seleccionar({ tipo: 'llevar', id: cuenta.id });
    }
  },

  async atenderAviso(aviso, boton) {
    await conBoton(boton, () => atenderAviso(aviso.id));
  },

  async abrirMesa(mesa, boton) {
    const campo = campoPersonas(2);
    const personas = await abrirFormulario(nodos.dialogo, {
      titulo: `Abrir mesa ${mesa.numero}`,
      campos: [campo.nodo],
      confirmar: 'Abrir mesa',
      leer: () => campo.valor(),
    });
    if (!personas) return;
    const cuenta = await conBoton(boton, () => abrirCuenta(mesa.id, personas));
    if (cuenta) {
      mostrarToast(`Mesa ${mesa.numero} abierta.`);
      await refrescar();
    }
  },

  async liberarMesa(mesa, boton) {
    const hecho = await conBoton(boton, async () => {
      await liberarMesa(mesa.id);
      return true;
    });
    if (hecho) mostrarToast(`Mesa ${mesa.numero} lista para nuevos comensales.`);
  },

  async elegirProducto(cuenta, producto) {
    const partida = await abrirSelectorProducto(nodos.hoja, producto);
    if (!partida) return;
    agregarARonda(cuenta.id, partida);
    panelCuenta.refrescar();
    mostrarToast(`Agregado: ${partida.cantidad}× ${partida.nombre}`, { duracion: 1800 });
  },

  quitarPartida(cuenta, localId) {
    quitarDeRonda(cuenta.id, localId);
    panelCuenta.refrescar();
  },

  async enviarRonda(cuenta, boton) {
    const ronda = leerRonda(cuenta.id);
    if (ronda.length === 0) return;
    const enviada = await conBoton(boton, () => agregarRonda(cuenta.id, aPartidasNuevas(ronda)));
    if (enviada) {
      vaciarRonda(cuenta.id);
      mostrarToast(`Ronda ${enviada.numero} enviada a cocina.`);
      await refrescar();
    }
  },

  async entregarRonda(cuenta, ronda, boton) {
    const entregada = await conBoton(boton, () => entregarRonda(ronda.id));
    if (entregada) {
      mostrarToast(`Ronda ${entregada.numero} entregada.`, { duracion: 2000 });
      await refrescar();
    }
  },

  async cerrarCuenta(cuenta) {
    const datos = await abrirCierre(nodos.hoja, cuenta);
    if (!datos) return;
    const cerrada = await conBoton(null, () => cerrarCuenta(cuenta.id, datos));
    if (!cerrada) return;
    vaciarRonda(cuenta.id);
    mostrarToast(`Cuenta cerrada · ${formatearPrecio(cerrada.total)} en ${cerrada.metodo_pago}.`);
    if (cerrada.tipo === 'llevar') volver();
    await refrescar();
  },

  async cancelarCuenta(cuenta, boton) {
    const esMesa = cuenta.tipo === 'mesa';
    const confirmado = await confirmarAccion(nodos.dialogo, {
      titulo: esMesa ? `¿Cancelar la mesa ${cuenta.mesa_numero}?` : '¿Cancelar el pedido?',
      texto: 'Se usa cuando se abrió por error. La cuenta no tiene platillos enviados.',
      confirmar: 'Sí, cancelar',
      cancelar: 'No',
      peligro: true,
    });
    if (!confirmado) return;
    const hecho = await conBoton(boton, async () => {
      await cancelarCuentaVacia(cuenta.id);
      return true;
    });
    if (!hecho) return;
    vaciarRonda(cuenta.id);
    mostrarToast(esMesa ? `Mesa ${cuenta.mesa_numero} liberada.` : 'Pedido cancelado.');
    if (!esMesa) volver();
    await refrescar();
  },
};

const panelCuenta = crearPanelCuenta(nodos.panelCuenta, acciones);

function mostrarLogin() {
  nodos.vistaApp.hidden = true;
  nodos.vistaSesion.hidden = false;
  nodos.formulario.elements.namedItem('correo').focus();
}

async function entrar(sesion) {
  nodos.vistaSesion.hidden = true;
  nodos.vistaApp.hidden = false;
  nodos.vistaApp.dataset.vista = 'mesas';
  nodos.usuario.textContent = sesion.nombre;
  renderPanelMesasCargando(nodos.panelMesas);
  panelCuenta.render({ seleccion: null });
  try {
    estado.menu = await obtenerMenu();
  } catch (error) {
    manejarError(error);
  }
  await refrescar();
  detenerCambios = escucharCambios(refrescar);
  reloj = window.setInterval(refrescar, CONFIG.INTERVALO_REFRESCO_MS);
}

async function salir(mensaje = null) {
  detenerCambios?.();
  detenerCambios = null;
  window.clearInterval(reloj);
  estado.seleccion = null;
  estado.cuenta = null;
  estado.datos = { mesas: [], llevar: [], avisos: [] };
  listasPrevias = null;
  await cerrarSesion();
  mostrarLogin();
  if (mensaje) nodos.formulario.querySelector('#sesion-error').textContent = mensaje;
}

nodos.salir.addEventListener('click', () => salir());
prepararLogin(nodos.formulario, { roles: ROLES, sinAcceso: 'Este usuario no tiene acceso a la comanda.', alEntrar: entrar });

const sesion = sesionActual();
if (rolPermitido(sesion, ROLES)) entrar(sesion);
else mostrarLogin();