import { agregar, crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearPrecio, tiempoTranscurrido } from '../../shared/js/utils/format.js';

const ESTADOS = Object.freeze({
  libre: 'Libre',
  ocupada: 'Ocupada',
  por_cobrar: 'Por cobrar',
  por_limpiar: 'Por limpiar',
});

const TEXTO_AVISO = Object.freeze({
  llamar_mesero: 'llama al mesero',
  pedir_cuenta: 'pide la cuenta',
});

function hace(fechaIso) {
  const tiempo = tiempoTranscurrido(fechaIso);
  return tiempo === 'ahora' ? 'Justo ahora' : `Hace ${tiempo}`;
}

function tarjetaAviso(aviso, alAtender) {
  return crear('li', { clase: `aviso aviso--${aviso.tipo}` }, [
    icono(aviso.tipo === 'pedir_cuenta' ? 'recibo' : 'campana', { tamano: 20 }),
    crear('span', { clase: 'aviso__texto' }, [
      crear('strong', { texto: `Mesa ${aviso.mesa_numero} ${TEXTO_AVISO[aviso.tipo]}` }),
      crear('span', { texto: hace(aviso.creado_en) }),
    ]),
    crear('button', {
      clase: 'boton aviso__boton',
      texto: 'Atender',
      attrs: { type: 'button' },
      on: { click: (evento) => alAtender(aviso, evento.currentTarget) },
    }),
  ]);
}

function marcaListas(cantidad) {
  if (!cantidad) return null;
  return crear('span', { clase: 'pastilla marca-lista', texto: cantidad === 1 ? 'Ronda lista' : `${cantidad} rondas listas` });
}

function tarjetaMesa(mesa, seleccionada, alElegir) {
  const ocupada = mesa.estado === 'ocupada' || mesa.estado === 'por_cobrar';
  const detalle = ocupada
    ? [
        crear('span', { clase: 'mesa__dato', texto: `${mesa.personas} pers · ${tiempoTranscurrido(mesa.abierta_en)}` }),
        crear('span', { clase: 'mesa__total', texto: formatearPrecio(mesa.total) }),
        crear('span', { clase: 'mesa__dato', texto: mesa.mesero }),
        marcaListas(mesa.rondas_listas),
      ].filter(Boolean)
    : [];
  return crear(
    'button',
    {
      clase: `mesa mesa--${mesa.estado}`,
      attrs: { type: 'button', 'aria-pressed': String(seleccionada), 'aria-label': `Mesa ${mesa.numero}, ${ESTADOS[mesa.estado]}` },
      on: { click: () => alElegir(mesa) },
    },
    [
      crear('span', { clase: 'mesa__fila' }, [
        crear('span', { clase: 'mesa__numero', texto: mesa.numero }),
        mesa.avisos.length > 0
          ? crear('span', { clase: 'mesa__avisos', attrs: { 'aria-label': 'Aviso pendiente' } }, mesa.avisos.map((tipo) => icono(tipo === 'pedir_cuenta' ? 'recibo' : 'campana', { tamano: 16 })))
          : null,
      ]),
      crear('span', { clase: 'mesa__estado', texto: ESTADOS[mesa.estado] }),
      ...detalle,
    ],
  );
}

function tarjetaLlevar(cuenta, seleccionada, alElegir) {
  return crear(
    'button',
    { clase: 'llevar', attrs: { type: 'button', 'aria-pressed': String(seleccionada) }, on: { click: () => alElegir(cuenta) } },
    [
      crear('span', { clase: 'llevar__nombre', texto: cuenta.cliente_nombre }),
      crear('span', { clase: 'llevar__dato', texto: `${tiempoTranscurrido(cuenta.abierta_en)} · ${cuenta.mesero}` }),
      crear('span', { clase: 'llevar__total', texto: formatearPrecio(cuenta.total) }),
      marcaListas(cuenta.rondas_listas),
    ].filter(Boolean),
  );
}

export function renderPanelMesas(nodo, { mesas, llevar, avisos, seleccion }, acciones) {
  const desplazamiento = nodo.scrollTop;
  vaciar(nodo);
  const libres = mesas.filter((mesa) => mesa.estado === 'libre').length;
  agregar(
    nodo,
    avisos.length > 0
      ? crear('section', { clase: 'bloque', attrs: { 'aria-labelledby': 'titulo-avisos' } }, [
          crear('h2', { clase: 'bloque__titulo', attrs: { id: 'titulo-avisos' } }, [
            'Avisos',
            crear('span', { clase: 'pastilla pastilla--acento', texto: avisos.length }),
          ]),
          crear('ul', { clase: 'avisos' }, avisos.map((aviso) => tarjetaAviso(aviso, acciones.atenderAviso))),
        ])
      : null,
    crear('section', { clase: 'bloque', attrs: { 'aria-labelledby': 'titulo-mesas' } }, [
      crear('h2', { clase: 'bloque__titulo', attrs: { id: 'titulo-mesas' } }, [
        'Mesas',
        crear('span', { clase: 'bloque__dato', texto: `${libres} libres` }),
      ]),
      crear(
        'div',
        { clase: 'mesas' },
        mesas.map((mesa) => tarjetaMesa(mesa, seleccion?.tipo === 'mesa' && seleccion.id === mesa.id, acciones.elegirMesa)),
      ),
    ]),
    crear('section', { clase: 'bloque', attrs: { 'aria-labelledby': 'titulo-llevar' } }, [
      crear('h2', { clase: 'bloque__titulo', attrs: { id: 'titulo-llevar' } }, [
        'Para llevar',
        crear('button', { clase: 'boton boton--fantasma bloque__accion', texto: '+ Nuevo', attrs: { type: 'button' }, on: { click: acciones.nuevoLlevar } }),
      ]),
      llevar.length > 0
        ? crear(
            'div',
            { clase: 'llevar-lista' },
            llevar.map((cuenta) => tarjetaLlevar(cuenta, seleccion?.tipo === 'llevar' && seleccion.id === cuenta.id, acciones.elegirLlevar)),
          )
        : crear('p', { clase: 'bloque__vacio', texto: 'Sin pedidos para llevar abiertos.' }),
    ]),
  );
  nodo.scrollTop = desplazamiento;
}

export function renderPanelMesasCargando(nodo) {
  vaciar(nodo);
  nodo.append(
    crear('div', { clase: 'bloque', attrs: { 'aria-hidden': 'true' } }, [
      crear('span', { clase: 'esqueleto esqueleto--linea' }),
      crear('div', { clase: 'mesas' }, Array.from({ length: 5 }, () => crear('span', { clase: 'esqueleto mesa-esqueleto' }))),
    ]),
    crear('p', { clase: 'sr-only', texto: 'Cargando mesas…' }),
  );
}