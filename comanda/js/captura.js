import { LIMITES, normalizarNota, validarSeleccion } from '../../shared/js/datos/partidas.js';
import { crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearPrecio, resumenOpciones, textoPrecio } from '../../shared/js/utils/format.js';

function filaProducto(producto, alElegir) {
  const resumen = resumenOpciones(producto);
  return crear(
    'button',
    {
      clase: `catalogo__producto${producto.disponible ? '' : ' catalogo__producto--agotado'}`,
      attrs: { type: 'button', disabled: !producto.disponible },
      on: { click: () => alElegir(producto) },
    },
    [
      crear('span', { clase: 'catalogo__texto' }, [
        crear('span', { clase: 'catalogo__nombre', texto: producto.nombre }),
        resumen ? crear('span', { clase: 'catalogo__resumen', texto: resumen }) : null,
      ]),
      producto.disponible
        ? crear('span', { clase: 'catalogo__precio' }, [
            textoPrecio(producto),
            producto.unidad ? crear('small', { texto: producto.unidad }) : null,
          ])
        : crear('span', { clase: 'pastilla pastilla--gris', texto: 'Agotado' }),
    ],
  );
}

export function renderCatalogo(nodo, menu, alElegir) {
  vaciar(nodo);
  const categorias = menu.filter((categoria) => categoria.productos.length > 0);
  const chips = crear('div', { clase: 'catalogo__categorias', attrs: { 'aria-label': 'Ir a categoría' } });
  const lista = crear('div', { clase: 'catalogo__lista' });
  const secciones = categorias.map((categoria) =>
    crear('section', { clase: 'catalogo__seccion', datos: { categoria: categoria.id }, attrs: { 'aria-label': categoria.nombre } }, [
      crear('h3', { clase: 'catalogo__titulo', texto: categoria.nombre }),
      crear('div', { clase: 'catalogo__productos' }, categoria.productos.map((producto) => filaProducto(producto, alElegir))),
    ]),
  );
  const botones = categorias.map((categoria, indice) =>
    crear('button', {
      clase: 'categoria-boton',
      texto: categoria.nombre,
      attrs: { type: 'button', 'aria-current': String(indice === 0) },
      on: { click: () => lista.scrollTo({ top: secciones[indice].offsetTop, behavior: 'smooth' }) },
    }),
  );

  const marcarActiva = () => {
    const limite = lista.scrollTop + 8;
    const alFinal = lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 2;
    let activa = 0;
    secciones.forEach((seccion, indice) => {
      if (seccion.offsetTop <= limite) activa = indice;
    });
    if (alFinal) activa = secciones.length - 1;
    botones.forEach((boton, indice) => boton.setAttribute('aria-current', String(indice === activa)));
    const chip = botones[activa];
    if (chip) chips.scrollTo({ left: chip.offsetLeft - chips.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  };

  let pendiente = false;
  lista.addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(() => {
      pendiente = false;
      marcarActiva();
    });
  });

  chips.append(...botones);
  lista.append(...secciones);
  nodo.append(chips, lista);
}

function bloqueGrupo(grupo) {
  const unica = grupo.seleccion === 'unica';
  const disponibles = grupo.opciones.filter((opcion) => opcion.disponible);
  const preseleccion = unica && grupo.requerido && disponibles.length === 1 ? disponibles[0].id : null;
  return crear('fieldset', { clase: 'selector__grupo' }, [
    crear('legend', { clase: 'selector__leyenda' }, [
      grupo.nombre,
      crear('span', { texto: grupo.requerido ? ' · obligatorio' : ' · opcional' }),
    ]),
    crear(
      'div',
      { clase: 'opciones-chips' },
      grupo.opciones.map((opcion) =>
        crear('label', { clase: 'opcion-chip' }, [
          crear('input', {
            attrs: {
              type: unica ? 'radio' : 'checkbox',
              name: grupo.id,
              value: opcion.id,
              disabled: !opcion.disponible,
              checked: opcion.id === preseleccion,
            },
          }),
          crear('span', {}, [
            opcion.nombre,
            opcion.precio_extra > 0 ? crear('small', { texto: `+${formatearPrecio(opcion.precio_extra)}` }) : null,
            !opcion.disponible ? crear('small', { texto: 'agotado' }) : null,
          ]),
        ]),
      ),
    ),
  ]);
}

export function abrirSelectorProducto(hoja, producto) {
  vaciar(hoja);
  hoja.setAttribute('aria-labelledby', 'selector-titulo');
  let cantidad = 1;
  const salida = crear('output', { texto: cantidad, attrs: { 'aria-live': 'polite' } });
  const menos = crear('button', { texto: '−', attrs: { type: 'button', 'aria-label': 'Quitar uno' } });
  const mas = crear('button', { texto: '+', attrs: { type: 'button', 'aria-label': 'Agregar uno' } });
  const nota = crear('textarea', {
    clase: 'campo__entrada',
    attrs: { id: 'selector-nota', maxlength: LIMITES.NOTA_MAX, rows: 2, placeholder: 'Ej. salsa muy picante aparte' },
  });
  const precio = crear('strong', { clase: 'selector__precio' });
  const faltan = crear('p', { clase: 'campo__error', attrs: { 'aria-live': 'polite' } });
  const agregar = crear('button', { clase: 'boton boton--primario selector__agregar', attrs: { type: 'submit' } });
  const formulario = crear('form', { clase: 'selector', attrs: { novalidate: true } }, [
    crear('div', { clase: 'selector__encabezado' }, [
      crear('div', {}, [crear('h2', { clase: 'selector__titulo', texto: producto.nombre, attrs: { id: 'selector-titulo' } }), precio]),
      crear('button', {
        clase: 'boton boton--fantasma boton--icono',
        attrs: { type: 'button', 'aria-label': 'Cerrar' },
        on: { click: () => hoja.close() },
      }, [icono('cerrar')]),
    ]),
    crear('div', { clase: 'selector__cuerpo' }, [
      ...producto.grupos.filter((grupo) => grupo.opciones.length > 0).map(bloqueGrupo),
      crear('div', { clase: 'selector__fila' }, [
        crear('span', { clase: 'campo__etiqueta', texto: 'Cantidad' }),
        crear('div', { clase: 'contador' }, [menos, salida, mas]),
      ]),
      crear('div', { clase: 'campo' }, [crear('label', { clase: 'campo__etiqueta', texto: 'Nota para cocina (opcional)', attrs: { for: 'selector-nota' } }), nota]),
    ]),
    crear('div', { clase: 'selector__pie' }, [faltan, agregar]),
  ]);

  const opcionesElegidas = () => [...formulario.querySelectorAll('input:checked')].map((entrada) => entrada.value);

  const actualizar = () => {
    const resultado = validarSeleccion(producto, opcionesElegidas());
    const unitario = resultado.valida ? resultado.precio_unitario : null;
    precio.textContent = unitario === null ? textoPrecio(producto) : formatearPrecio(unitario);
    salida.textContent = String(cantidad);
    menos.disabled = cantidad <= 1;
    mas.disabled = cantidad >= LIMITES.CANTIDAD_MAX;
    agregar.disabled = !resultado.valida;
    agregar.textContent = resultado.valida ? `Agregar · ${formatearPrecio(unitario * cantidad)}` : 'Agregar';
    faltan.textContent = resultado.motivo === 'FALTAN_OPCIONES' ? `Elige: ${resultado.faltantes.join(', ').toLowerCase()}` : '';
    return resultado;
  };

  menos.addEventListener('click', () => {
    cantidad = Math.max(1, cantidad - 1);
    actualizar();
  });
  mas.addEventListener('click', () => {
    cantidad = Math.min(LIMITES.CANTIDAD_MAX, cantidad + 1);
    actualizar();
  });
  formulario.addEventListener('change', actualizar);

  hoja.append(formulario);
  actualizar();

  return new Promise((resolver) => {
    let partida = null;
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const resultado = actualizar();
      if (!resultado.valida) return;
      partida = {
        producto_id: producto.id,
        opcion_ids: resultado.opciones.map((opcion) => opcion.id),
        cantidad,
        nota: normalizarNota(nota.value),
        nombre: producto.nombre,
        opciones: resultado.opciones.map((opcion) => opcion.nombre),
        precio_unitario: resultado.precio_unitario,
      };
      hoja.close();
    });
    hoja.addEventListener('close', () => resolver(partida), { once: true });
    hoja.showModal();
    hoja.scrollTop = 0;
  });
}