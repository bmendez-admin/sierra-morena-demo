import { CONFIG } from '../../shared/js/config.js';
import { agregar, crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearHora, tiempoTranscurrido } from '../../shared/js/utils/format.js';

export const COLUMNAS = Object.freeze([
  Object.freeze({ estado: 'pendiente', titulo: 'Pendientes', corto: 'Pendientes', vacio: 'Sin rondas nuevas.' }),
  Object.freeze({ estado: 'en_preparacion', titulo: 'En preparación', corto: 'Preparando', vacio: 'Nada en preparación.' }),
  Object.freeze({ estado: 'lista', titulo: 'Listas para servir', corto: 'Listas', vacio: 'Nada esperando al mesero.' }),
]);

export const AVANCE = Object.freeze({
  pendiente: Object.freeze({ texto: 'Empezar', siguiente: 'en_preparacion', clase: 'boton--primario' }),
  en_preparacion: Object.freeze({ texto: 'Listo', siguiente: 'lista', clase: 'boton--exito' }),
});

export const TEXTO_ESTADO = Object.freeze({
  pendiente: 'pendiente',
  en_preparacion: 'en preparación',
  lista: 'lista',
});

const MS_MINUTO = 60000;

export function nivelEspera(desdeIso, ahora = Date.now()) {
  const minutos = (ahora - Date.parse(desdeIso)) / MS_MINUTO;
  if (minutos >= CONFIG.COCINA_ROJO_MIN) return 'rojo';
  if (minutos >= CONFIG.COCINA_AMBAR_MIN) return 'ambar';
  return 'normal';
}

function textoTiempo(ticket) {
  if (ticket.estado !== 'lista') return tiempoTranscurrido(ticket.enviada_en);
  const transcurrido = tiempoTranscurrido(ticket.lista_en);
  return transcurrido === 'ahora' ? 'Lista ahora' : `Lista hace ${transcurrido}`;
}

function lineaPartida(partida) {
  return crear('li', { clase: 'ticket__partida' }, [
    crear('span', { clase: 'ticket__cantidad', texto: `${partida.cantidad}×` }),
    crear('span', { clase: 'ticket__platillo' }, [
      crear('span', { clase: 'ticket__nombre', texto: partida.nombre }),
      partida.opciones.length > 0 ? crear('span', { clase: 'ticket__opciones', texto: partida.opciones.join(' · ') }) : null,
      partida.nota ? crear('span', { clase: 'ticket__nota' }, [icono('alerta', { tamano: 14 }), crear('span', { texto: partida.nota })]) : null,
    ]),
  ]);
}

function tarjetaTicket(ticket, nuevo, alAvanzar) {
  const avance = AVANCE[ticket.estado];
  const nivel = ticket.estado === 'lista' ? 'normal' : nivelEspera(ticket.enviada_en);
  const meta = [
    ticket.mesero,
    ticket.personas ? `${ticket.personas} pers` : null,
    `Enviada ${formatearHora(ticket.enviada_en)}`,
  ].filter(Boolean).join(' · ');
  return crear(
    'article',
    {
      clase: `ticket ticket--${ticket.estado} ticket--${nivel}${nuevo ? ' ticket--nuevo' : ''}`,
      datos: { ronda: ticket.ronda_id },
      attrs: { 'aria-label': `${ticket.etiqueta}, ronda ${ticket.numero_ronda}` },
    },
    [
      crear('header', { clase: 'ticket__encabezado' }, [
        crear('div', { clase: 'ticket__titulos' }, [
          crear('h3', { clase: 'ticket__etiqueta', texto: ticket.etiqueta }),
          crear('span', { clase: 'ticket__ronda', texto: `Ronda ${ticket.numero_ronda}` }),
        ]),
        crear('span', { clase: 'ticket__tiempo', datos: { tiempo: '' } }, [icono('reloj', { tamano: 14 }), crear('span', { texto: textoTiempo(ticket) })]),
      ]),
      crear('p', { clase: 'ticket__meta', texto: meta }),
      crear('ul', { clase: 'ticket__partidas' }, ticket.partidas.map(lineaPartida)),
      avance
        ? crear('button', {
            clase: `boton ${avance.clase} boton--bloque ticket__accion`,
            texto: avance.texto,
            attrs: { type: 'button' },
            on: { click: (evento) => alAvanzar(ticket, evento.currentTarget) },
          })
        : crear('p', { clase: 'ticket__espera', texto: 'Esperando al mesero' }),
    ],
  );
}

export function renderSelector(nav, tickets, activa, alElegir) {
  vaciar(nav);
  nav.append(
    ...COLUMNAS.map((columna) =>
      crear('button', {
        clase: 'segmentado__opcion',
        texto: `${columna.corto} (${tickets.filter((ticket) => ticket.estado === columna.estado).length})`,
        attrs: { type: 'button', role: 'tab', 'aria-selected': String(columna.estado === activa) },
        on: { click: () => alElegir(columna.estado) },
      }),
    ),
  );
}

export function renderTablero(nodo, tickets, nuevos, alAvanzar) {
  const desplazamientos = new Map(
    [...nodo.querySelectorAll('.columna')].map((columna) => [columna.dataset.estado, columna.querySelector('.columna__lista')?.scrollTop ?? 0]),
  );
  vaciar(nodo);
  for (const columna of COLUMNAS) {
    const propios = tickets.filter((ticket) => ticket.estado === columna.estado);
    const lista = crear(
      'div',
      { clase: 'columna__lista' },
      propios.length > 0
        ? propios.map((ticket) => tarjetaTicket(ticket, nuevos.has(ticket.ronda_id), alAvanzar))
        : [crear('p', { clase: 'columna__vacio', texto: columna.vacio })],
    );
    agregar(
      nodo,
      crear('section', { clase: `columna columna--${columna.estado}`, datos: { estado: columna.estado }, attrs: { 'aria-label': columna.titulo } }, [
        crear('h2', { clase: 'columna__titulo' }, [columna.titulo, crear('span', { clase: 'columna__conteo', texto: propios.length })]),
        lista,
      ]),
    );
    lista.scrollTop = desplazamientos.get(columna.estado) ?? 0;
  }
}

export function actualizarTiempos(nodo, tickets) {
  const porId = new Map(tickets.map((ticket) => [ticket.ronda_id, ticket]));
  for (const tarjeta of nodo.querySelectorAll('.ticket')) {
    const ticket = porId.get(tarjeta.dataset.ronda);
    if (!ticket) continue;
    tarjeta.querySelector('[data-tiempo] span').textContent = textoTiempo(ticket);
    if (ticket.estado === 'lista') continue;
    const nivel = nivelEspera(ticket.enviada_en);
    tarjeta.classList.remove('ticket--normal', 'ticket--ambar', 'ticket--rojo');
    tarjeta.classList.add(`ticket--${nivel}`);
  }
}

export function renderTableroCargando(nodo) {
  vaciar(nodo);
  nodo.append(
    ...COLUMNAS.map((columna) =>
      crear('section', { clase: `columna columna--${columna.estado}`, datos: { estado: columna.estado }, attrs: { 'aria-hidden': 'true' } }, [
        crear('span', { clase: 'esqueleto esqueleto--linea' }),
        crear('span', { clase: 'esqueleto ticket-esqueleto' }),
      ]),
    ),
    crear('p', { clase: 'sr-only', texto: 'Cargando pedidos…' }),
  );
}