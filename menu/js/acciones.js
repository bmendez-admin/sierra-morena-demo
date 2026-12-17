import { CONFIG } from '../../shared/js/config.js';
import { crearAviso } from '../../shared/js/api/avisos.js';
import { aErrorApp } from '../../shared/js/errores.js';
import { crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { mostrarToast } from '../../shared/js/utils/toast.js';

const ACCIONES = Object.freeze([
  {
    tipo: 'llamar_mesero',
    etiqueta: 'Llamar al mesero',
    enEspera: 'Avisado',
    icono: 'campana',
    estilo: 'boton--secundario',
    titulo: '¿Llamar al mesero?',
    texto: (mesa) => `Avisaremos al personal que la mesa ${mesa} necesita atención.`,
    confirmar: 'Sí, llamar',
    exito: 'Listo, el mesero va en camino.',
  },
  {
    tipo: 'pedir_cuenta',
    etiqueta: 'Pedir la cuenta',
    enEspera: 'Cuenta pedida',
    icono: 'recibo',
    estilo: 'boton--primario',
    titulo: '¿Pedir la cuenta?',
    texto: (mesa) => `Avisaremos al personal que la mesa ${mesa} quiere pagar.`,
    confirmar: 'Sí, pedirla',
    exito: 'Listo, tu cuenta va en camino.',
  },
]);

const intervalos = new WeakMap();

function claveEspera(token, tipo) {
  return `sierra-morena:aviso:${token}:${tipo}`;
}

function leerFinEspera(token, tipo) {
  try {
    return Number(window.localStorage.getItem(claveEspera(token, tipo))) || 0;
  } catch {
    return 0;
  }
}

function guardarFinEspera(token, tipo, fin) {
  try {
    window.localStorage.setItem(claveEspera(token, tipo), String(fin));
  } catch {
    return;
  }
}

function pintarBoton(boton, accion, contenido) {
  vaciar(boton);
  boton.append(...contenido);
  boton.setAttribute('aria-label', accion.etiqueta);
}

function detenerEspera(boton) {
  window.clearInterval(intervalos.get(boton));
  intervalos.delete(boton);
}

function pintarNormal(boton, accion) {
  detenerEspera(boton);
  boton.disabled = false;
  pintarBoton(boton, accion, [icono(accion.icono, { tamano: 18 }), crear('span', { texto: accion.etiqueta })]);
}

function pintarEnviando(boton, accion) {
  boton.disabled = true;
  pintarBoton(boton, accion, [crear('span', { clase: 'spinner', attrs: { 'aria-hidden': 'true' } }), crear('span', { texto: 'Enviando…' })]);
}

function iniciarEspera(boton, accion, fin) {
  detenerEspera(boton);
  boton.disabled = true;
  const etiqueta = crear('span');
  pintarBoton(boton, accion, [icono('check', { tamano: 18 }), etiqueta]);
  const actualizar = () => {
    const restante = Math.ceil((fin - Date.now()) / 1000);
    if (restante <= 0) {
      pintarNormal(boton, accion);
      return;
    }
    etiqueta.textContent = `${accion.enEspera} · ${restante} s`;
  };
  intervalos.set(boton, window.setInterval(actualizar, 1000));
  actualizar();
}

function confirmar(dialogo, accion, numeroMesa) {
  vaciar(dialogo);
  dialogo.setAttribute('aria-labelledby', 'confirmar-titulo');
  dialogo.append(
    crear('form', { attrs: { method: 'dialog' } }, [
      crear('h2', { clase: 'dialogo__titulo', texto: accion.titulo, attrs: { id: 'confirmar-titulo' } }),
      crear('p', { clase: 'dialogo__texto', texto: accion.texto(numeroMesa) }),
      crear('div', { clase: 'dialogo__acciones' }, [
        crear('button', { clase: 'boton boton--fantasma', texto: 'Cancelar', attrs: { value: 'cancelar' } }),
        crear('button', { clase: 'boton boton--primario', texto: accion.confirmar, attrs: { value: 'confirmar', autofocus: true } }),
      ]),
    ]),
  );
  dialogo.returnValue = '';
  return new Promise((resolver) => {
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'confirmar'), { once: true });
    dialogo.showModal();
  });
}

function crearBotonAccion(accion, { token, mesa, dialogo }) {
  let ocupado = false;
  const boton = crear('button', { clase: `boton ${accion.estilo}`, attrs: { type: 'button' } });
  const finGuardado = leerFinEspera(token, accion.tipo);
  if (finGuardado > Date.now()) iniciarEspera(boton, accion, finGuardado);
  else pintarNormal(boton, accion);

  boton.addEventListener('click', async () => {
    if (ocupado || boton.disabled) return;
    ocupado = true;
    try {
      const aceptado = await confirmar(dialogo, accion, mesa.numero);
      if (!aceptado) return;
      pintarEnviando(boton, accion);
      await crearAviso(token, accion.tipo);
      const fin = Date.now() + CONFIG.AVISO_ESPERA_SEG * 1000;
      guardarFinEspera(token, accion.tipo, fin);
      iniciarEspera(boton, accion, fin);
      mostrarToast(accion.exito);
    } catch (error) {
      const fallo = aErrorApp(error);
      if (fallo.codigo === 'LIMITE' && fallo.detalle.restanteSeg) {
        const fin = Date.now() + fallo.detalle.restanteSeg * 1000;
        guardarFinEspera(token, accion.tipo, fin);
        iniciarEspera(boton, accion, fin);
      } else {
        pintarNormal(boton, accion);
      }
      mostrarToast(fallo.message, { tipo: 'error', duracion: 5000 });
    } finally {
      ocupado = false;
    }
  });
  return boton;
}

export function montarAcciones(contenedor, { token, mesa, dialogo }) {
  vaciar(contenedor);
  if (!mesa) {
    contenedor.append(
      crear('p', { clase: 'barra__aviso' }, [
        icono('alerta', { tamano: 20 }),
        crear('span', { texto: 'Escanea el QR de tu mesa para llamar al mesero o pedir la cuenta.' }),
      ]),
    );
    return;
  }
  contenedor.append(
    crear('div', { clase: 'barra__acciones' }, ACCIONES.map((accion) => crearBotonAccion(accion, { token, mesa, dialogo }))),
  );
}