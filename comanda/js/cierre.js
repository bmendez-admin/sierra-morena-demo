import { crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearPrecio } from '../../shared/js/utils/format.js';

const PORCENTAJES = Object.freeze([0, 10, 15]);

function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

function leerMonto(entrada) {
  const texto = entrada.value.trim().replace(',', '.');
  if (texto === '') return null;
  const monto = Number(texto);
  return Number.isFinite(monto) && monto >= 0 ? redondear(monto) : NaN;
}

function botonSegmento(texto, valor, alElegir) {
  return crear('button', {
    clase: 'segmentado__opcion',
    texto,
    attrs: { type: 'button', 'aria-pressed': 'false' },
    datos: { valor },
    on: { click: () => alElegir(valor) },
  });
}

function marcar(grupo, valor) {
  for (const boton of grupo.querySelectorAll('.segmentado__opcion')) {
    boton.setAttribute('aria-pressed', String(boton.dataset.valor === String(valor)));
  }
}

function fila(etiqueta, valor, clase = '') {
  return crear('div', { clase: `cierre__fila ${clase}`.trim() }, [crear('span', { texto: etiqueta }), valor]);
}

export function abrirCierre(hoja, cuenta) {
  vaciar(hoja);
  hoja.setAttribute('aria-labelledby', 'cierre-titulo');
  const subtotal = cuenta.subtotal;
  let modoPropina = '10';
  let metodo = 'efectivo';

  const entradaPropina = crear('input', {
    clase: 'campo__entrada',
    attrs: { id: 'cierre-propina', type: 'text', inputmode: 'decimal', placeholder: '0', 'aria-label': 'Propina en pesos' },
  });
  const entradaRecibido = crear('input', {
    clase: 'campo__entrada',
    attrs: { id: 'cierre-recibido', type: 'text', inputmode: 'decimal', placeholder: 'Opcional' },
  });
  const valorPropina = crear('strong');
  const valorTotal = crear('strong');
  const valorCambio = crear('strong');
  const filaCambio = fila('Cambio', valorCambio, 'cierre__fila--cambio');
  const campoRecibido = crear('div', { clase: 'campo' }, [
    crear('label', { clase: 'campo__etiqueta', texto: 'Recibido en efectivo', attrs: { for: 'cierre-recibido' } }),
    entradaRecibido,
  ]);
  const error = crear('p', { clase: 'campo__error', attrs: { role: 'alert' } });
  const cobrar = crear('button', { clase: 'boton boton--primario boton--bloque', attrs: { type: 'submit' } });

  const grupoPropina = crear('div', { clase: 'segmentado', attrs: { role: 'group', 'aria-label': 'Propina' } }, [
    ...PORCENTAJES.map((porcentaje) => botonSegmento(`${porcentaje} %`, String(porcentaje), elegirPropina)),
    botonSegmento('Otra', 'otra', elegirPropina),
  ]);
  const grupoMetodo = crear('div', { clase: 'segmentado', attrs: { role: 'group', 'aria-label': 'Método de pago' } }, [
    botonSegmento('Efectivo', 'efectivo', elegirMetodo),
    botonSegmento('Tarjeta', 'tarjeta', elegirMetodo),
  ]);

  function calcular() {
    const propina = modoPropina === 'otra' ? leerMonto(entradaPropina) ?? 0 : redondear((subtotal * Number(modoPropina)) / 100);
    const total = redondear(subtotal + (Number.isNaN(propina) ? 0 : propina));
    const recibido = metodo === 'efectivo' ? leerMonto(entradaRecibido) : null;
    let mensaje = '';
    if (Number.isNaN(propina)) mensaje = 'Escribe una propina válida.';
    else if (propina > subtotal) mensaje = 'La propina no puede ser mayor que el consumo.';
    else if (Number.isNaN(recibido)) mensaje = 'Escribe un monto recibido válido.';
    else if (recibido !== null && recibido < total) mensaje = `Faltan ${formatearPrecio(total - recibido)} para cubrir el total.`;
    return { propina, total, recibido, mensaje };
  }

  function actualizar() {
    const { propina, total, recibido, mensaje } = calcular();
    marcar(grupoPropina, modoPropina);
    marcar(grupoMetodo, metodo);
    entradaPropina.hidden = modoPropina !== 'otra';
    campoRecibido.hidden = metodo !== 'efectivo';
    valorPropina.textContent = Number.isNaN(propina) ? '—' : formatearPrecio(propina);
    valorTotal.textContent = formatearPrecio(total);
    filaCambio.hidden = recibido === null || Number.isNaN(recibido) || recibido < total;
    valorCambio.textContent = recibido !== null && !Number.isNaN(recibido) ? formatearPrecio(recibido - total) : '';
    entradaPropina.setAttribute('aria-invalid', String(modoPropina === 'otra' && (Number.isNaN(propina) || propina > subtotal)));
    error.textContent = mensaje;
    cobrar.disabled = Boolean(mensaje);
    cobrar.textContent = `Cobrar ${formatearPrecio(total)}`;
  }

  function elegirPropina(valor) {
    modoPropina = valor;
    actualizar();
    if (valor === 'otra') entradaPropina.focus();
  }

  function elegirMetodo(valor) {
    metodo = valor;
    actualizar();
  }

  const titulo = cuenta.tipo === 'mesa' ? `Cerrar mesa ${cuenta.mesa_numero}` : `Cerrar pedido de ${cuenta.cliente_nombre}`;
  const formulario = crear('form', { clase: 'selector', attrs: { novalidate: true } }, [
    crear('div', { clase: 'selector__encabezado' }, [
      crear('h2', { clase: 'selector__titulo', texto: titulo, attrs: { id: 'cierre-titulo' } }),
      crear('button', {
        clase: 'boton boton--fantasma boton--icono',
        attrs: { type: 'button', 'aria-label': 'Cerrar' },
        on: { click: () => hoja.close() },
      }, [icono('cerrar')]),
    ]),
    crear('div', { clase: 'selector__cuerpo' }, [
      fila('Consumo', crear('strong', { texto: formatearPrecio(subtotal) })),
      crear('div', { clase: 'campo' }, [crear('span', { clase: 'campo__etiqueta', texto: 'Propina' }), grupoPropina, entradaPropina]),
      crear('div', { clase: 'campo' }, [crear('span', { clase: 'campo__etiqueta', texto: 'Método de pago' }), grupoMetodo]),
      campoRecibido,
      crear('div', { clase: 'cierre__resumen' }, [
        fila('Propina', valorPropina),
        fila('Total a cobrar', valorTotal, 'cierre__fila--total'),
        filaCambio,
      ]),
    ]),
    crear('div', { clase: 'selector__pie' }, [error, cobrar]),
  ]);

  formulario.addEventListener('input', actualizar);
  hoja.append(formulario);
  actualizar();

  return new Promise((resolver) => {
    let resultado = null;
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const { propina, mensaje } = calcular();
      if (mensaje) return;
      resultado = { metodo, propina };
      hoja.close();
    });
    hoja.addEventListener('close', () => resolver(resultado), { once: true });
    hoja.showModal();
    hoja.scrollTop = 0;
  });
}