import { agregar, crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearHora, formatearPrecio, tiempoTranscurrido } from '../../shared/js/utils/format.js';
import { renderCatalogo } from './captura.js';
import { leerRonda, resumenRonda } from './ronda-local.js';

const ESTADO_RONDA = Object.freeze({
  pendiente: 'En espera',
  en_preparacion: 'En preparación',
  lista: 'Lista',
  entregada: 'Entregada',
});

function lineaPartida(partida, accionQuitar = null) {
  const detalle = [...partida.opciones, partida.nota ? `Nota: ${partida.nota}` : null].filter(Boolean).join(' · ');
  return crear('li', { clase: `partida${partida.estado === 'cancelada' ? ' partida--cancelada' : ''}` }, [
    crear('span', { clase: 'partida__cantidad', texto: `${partida.cantidad}×` }),
    crear('span', { clase: 'partida__cuerpo' }, [
      crear('span', { clase: 'partida__nombre', texto: partida.nombre }),
      detalle ? crear('span', { clase: 'partida__detalle', texto: detalle }) : null,
    ]),
    crear('span', { clase: 'partida__precio', texto: formatearPrecio(partida.cantidad * partida.precio_unitario) }),
    accionQuitar
      ? crear('button', {
          clase: 'boton boton--fantasma boton--icono partida__quitar',
          attrs: { type: 'button', 'aria-label': `Quitar ${partida.nombre}` },
          on: { click: accionQuitar },
        }, [icono('cerrar', { tamano: 16 })])
      : null,
  ]);
}

function bloqueEstado({ titulo, texto, boton }) {
  return crear('div', { clase: 'estado' }, [
    crear('p', { clase: 'estado__titulo', texto: titulo }),
    texto ? crear('p', { texto }) : null,
    boton,
  ]);
}

export function crearPanelCuenta(nodo, acciones) {
  let claveActual = null;
  let pestana = 'capturar';
  let catalogo = null;
  let ultimo = null;
  let reiniciarDesplazamiento = false;

  function encabezado({ titulo, subtitulo }) {
    return crear('header', { clase: 'cuenta__encabezado' }, [
      crear('button', {
        clase: 'boton boton--fantasma boton--icono cuenta__volver',
        attrs: { type: 'button', 'aria-label': 'Volver a mesas' },
        on: { click: acciones.volver },
      }, [crear('span', { texto: '‹', attrs: { 'aria-hidden': 'true' } })]),
      crear('div', {}, [
        crear('h2', { clase: 'cuenta__titulo', texto: titulo }),
        subtitulo ? crear('p', { clase: 'cuenta__subtitulo', texto: subtitulo }) : null,
      ]),
    ]);
  }

  function barraRonda(cuenta) {
    const ronda = leerRonda(cuenta.id);
    const { piezas, total } = resumenRonda(ronda);
    if (ronda.length === 0) {
      return crear('div', { clase: 'ronda-barra ronda-barra--vacia' }, [crear('span', { texto: 'Toca un platillo para agregarlo a la ronda.' })]);
    }
    return crear('div', { clase: 'ronda-barra' }, [
      crear('button', {
        clase: 'ronda-barra__resumen',
        attrs: { type: 'button' },
        on: { click: () => cambiarPestana('cuenta') },
      }, [
        crear('strong', { texto: `Ronda en curso · ${piezas} ${piezas === 1 ? 'platillo' : 'platillos'}` }),
        crear('span', { texto: `${formatearPrecio(total)} · Revisar` }),
      ]),
      crear('button', {
        clase: 'boton boton--primario',
        texto: 'Enviar a cocina',
        attrs: { type: 'button' },
        on: { click: (evento) => acciones.enviarRonda(cuenta, evento.currentTarget) },
      }),
    ]);
  }

  function vistaCuenta(cuenta) {
    const ronda = leerRonda(cuenta.id);
    const { total: totalRonda } = resumenRonda(ronda);
    const bloques = [];
    if (ronda.length > 0) {
      bloques.push(
        crear('section', { clase: 'cuenta__bloque cuenta__bloque--curso' }, [
          crear('h3', { clase: 'cuenta__bloque-titulo' }, ['Ronda en curso', crear('span', { clase: 'pastilla pastilla--suave', texto: 'Sin enviar' })]),
          crear('ul', { clase: 'partidas' }, ronda.map((partida) => lineaPartida(partida, () => acciones.quitarPartida(cuenta, partida.local_id)))),
          crear('button', {
            clase: 'boton boton--primario boton--bloque',
            texto: `Enviar a cocina · ${formatearPrecio(totalRonda)}`,
            attrs: { type: 'button' },
            on: { click: (evento) => acciones.enviarRonda(cuenta, evento.currentTarget) },
          }),
        ]),
      );
    }
    for (const enviada of [...cuenta.rondas].reverse()) {
      bloques.push(
        crear('section', { clase: `cuenta__bloque${enviada.estado === 'lista' ? ' cuenta__bloque--lista' : ''}` }, [
          crear('h3', { clase: 'cuenta__bloque-titulo' }, [
            `Ronda ${enviada.numero} · ${formatearHora(enviada.enviada_en)}`,
            crear('span', { clase: `pastilla estado-ronda estado-ronda--${enviada.estado}`, texto: ESTADO_RONDA[enviada.estado] }),
          ]),
          crear('ul', { clase: 'partidas' }, enviada.partidas.map((partida) => lineaPartida(partida))),
          enviada.estado === 'lista'
            ? crear('button', {
                clase: 'boton boton--primario boton--bloque',
                texto: 'Marcar como entregada',
                attrs: { type: 'button' },
                on: { click: (evento) => acciones.entregarRonda(cuenta, enviada, evento.currentTarget) },
              })
            : null,
        ]),
      );
    }
    if (bloques.length === 0) {
      bloques.push(crear('p', { clase: 'bloque__vacio', texto: 'Todavía no hay platillos en esta cuenta.' }));
    }
    const pendienteSinEnviar = ronda.length > 0;
    const puedeCobrar = cuenta.subtotal > 0 && !pendienteSinEnviar;
    return crear('div', { clase: 'cuenta__detalle' }, [
      ...bloques,
      crear('div', { clase: 'cuenta__totales' }, [
        crear('span', { texto: 'Consumo' }),
        crear('strong', { texto: formatearPrecio(cuenta.subtotal) }),
      ]),
      pendienteSinEnviar ? crear('p', { clase: 'campo__ayuda', texto: 'Envía o quita la ronda en curso antes de cobrar.' }) : null,
      crear('div', { clase: 'cuenta__acciones' }, [
        cuenta.rondas.length === 0
          ? crear('button', {
              clase: 'boton boton--peligro',
              texto: cuenta.tipo === 'mesa' ? 'Cancelar mesa' : 'Cancelar pedido',
              attrs: { type: 'button' },
              on: { click: (evento) => acciones.cancelarCuenta(cuenta, evento.currentTarget) },
            })
          : null,
        crear('button', {
          clase: 'boton boton--primario',
          texto: 'Cerrar cuenta',
          attrs: { type: 'button', disabled: !puedeCobrar },
          on: { click: () => acciones.cerrarCuenta(cuenta) },
        }),
      ]),
    ]);
  }

  function cambiarPestana(valor) {
    pestana = valor;
    reiniciarDesplazamiento = true;
    if (ultimo) render(ultimo);
  }

  function pestanas(cuenta) {
    const piezas = resumenRonda(leerRonda(cuenta.id)).piezas;
    const opcion = (valor, texto) =>
      crear('button', {
        clase: 'segmentado__opcion',
        texto,
        attrs: { type: 'button', role: 'tab', 'aria-selected': String(pestana === valor) },
        on: { click: () => cambiarPestana(valor) },
      });
    return crear('div', { clase: 'segmentado cuenta__pestanas', attrs: { role: 'tablist', 'aria-label': 'Vista de la cuenta' } }, [
      opcion('capturar', 'Capturar'),
      opcion('cuenta', `Cuenta · ${formatearPrecio(cuenta.subtotal)}${piezas ? ` (+${piezas})` : ''}`),
    ]);
  }

  function subtituloCuenta(cuenta) {
    const partes = [
      cuenta.personas ? `${cuenta.personas} ${cuenta.personas === 1 ? 'persona' : 'personas'}` : null,
      cuenta.mesero,
      `abierta ${formatearHora(cuenta.abierta_en)} (${tiempoTranscurrido(cuenta.abierta_en)})`,
    ];
    return partes.filter(Boolean).join(' · ');
  }

  function render(contexto) {
    ultimo = contexto;
    const { seleccion, mesa, cuenta, menu, cargando } = contexto;
    const desplazamiento = reiniciarDesplazamiento ? 0 : nodo.querySelector('.cuenta__contenido')?.scrollTop ?? 0;
    reiniciarDesplazamiento = false;
    vaciar(nodo);

    if (!seleccion) {
      claveActual = null;
      nodo.append(bloqueEstado({ titulo: 'Selecciona una mesa', texto: 'O crea un pedido para llevar.' }));
      return;
    }
    if (cargando) {
      nodo.append(
        crear('div', { clase: 'cuenta__cargando', attrs: { 'aria-hidden': 'true' } }, [
          crear('span', { clase: 'esqueleto esqueleto--linea' }),
          crear('span', { clase: 'esqueleto mesa-esqueleto' }),
          crear('span', { clase: 'esqueleto mesa-esqueleto' }),
        ]),
        crear('p', { clase: 'sr-only', texto: 'Cargando cuenta…' }),
      );
      return;
    }
    if (seleccion.tipo === 'mesa' && !cuenta) {
      claveActual = null;
      const porLimpiar = mesa?.estado === 'por_limpiar';
      nodo.append(
        encabezado({ titulo: `Mesa ${mesa.numero}`, subtitulo: porLimpiar ? 'Por limpiar' : 'Libre' }),
        porLimpiar
          ? bloqueEstado({
              titulo: 'Mesa por limpiar',
              texto: 'Cuando la mesa esté lista para nuevos comensales, márcala como libre.',
              boton: crear('button', {
                clase: 'boton boton--primario',
                texto: 'Marcar como lista',
                attrs: { type: 'button' },
                on: { click: (evento) => acciones.liberarMesa(mesa, evento.currentTarget) },
              }),
            })
          : bloqueEstado({
              titulo: 'Mesa libre',
              texto: 'Abre la mesa para empezar a tomar el pedido.',
              boton: crear('button', {
                clase: 'boton boton--primario',
                texto: 'Abrir mesa',
                attrs: { type: 'button' },
                on: { click: (evento) => acciones.abrirMesa(mesa, evento.currentTarget) },
              }),
            }),
      );
      return;
    }
    if (!cuenta || cuenta.estado !== 'abierta') {
      claveActual = null;
      nodo.append(bloqueEstado({ titulo: 'Esta cuenta ya no está abierta', boton: crear('button', { clase: 'boton boton--fantasma', texto: 'Volver', attrs: { type: 'button' }, on: { click: acciones.volver } }) }));
      return;
    }

    if (claveActual !== cuenta.id) {
      claveActual = cuenta.id;
      pestana = 'capturar';
      catalogo = crear('div', { clase: 'catalogo' });
      renderCatalogo(catalogo, menu, (producto) => acciones.elegirProducto(cuenta, producto));
    }

    const titulo = cuenta.tipo === 'mesa' ? `Mesa ${cuenta.mesa_numero}` : `Para llevar · ${cuenta.cliente_nombre}`;
    const enCaptura = pestana === 'capturar';
    const contenido = crear('div', { clase: `cuenta__contenido${enCaptura ? ' cuenta__contenido--captura' : ''}` }, [enCaptura ? catalogo : vistaCuenta(cuenta)]);
    agregar(nodo, encabezado({ titulo, subtitulo: subtituloCuenta(cuenta) }), pestanas(cuenta), contenido, enCaptura ? barraRonda(cuenta) : null);
    if (!enCaptura) contenido.scrollTop = desplazamiento;
  }

  return {
    render,
    refrescar: () => ultimo && render(ultimo),
  };
}