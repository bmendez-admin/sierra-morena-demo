import { crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { formatearPrecio, grupoVariaPrecio, precioOpcion, textoPrecio } from '../../shared/js/utils/format.js';
import { fotoProducto } from './vistas.js';

function filaOpcion(producto, grupo, opcion) {
  const clases = ['hoja__opcion', !opcion.disponible && 'hoja__opcion--agotada'].filter(Boolean).join(' ');
  let valor = null;
  if (!opcion.disponible) {
    valor = crear('span', { clase: 'pastilla pastilla--gris', texto: 'Agotado' });
  } else if (grupoVariaPrecio(grupo)) {
    valor = crear('span', { clase: 'hoja__opcion-precio', texto: formatearPrecio(precioOpcion(producto, grupo, opcion)) });
  }
  return crear('li', { clase: clases }, [crear('span', { texto: opcion.nombre }), valor]);
}

function bloqueGrupo(producto, grupo) {
  return crear('section', { clase: 'hoja__grupo' }, [
    crear('h3', { clase: 'hoja__grupo-titulo', texto: grupo.nombre }),
    crear('ul', { clase: 'hoja__opciones' }, grupo.opciones.map((opcion) => filaOpcion(producto, grupo, opcion))),
  ]);
}

export function prepararHoja(dialogo) {
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
}

export function abrirDetalle(dialogo, producto) {
  vaciar(dialogo);
  dialogo.setAttribute('aria-labelledby', 'hoja-titulo');
  const grupos = producto.grupos.filter((grupo) => grupo.requerido && grupo.opciones.length > 0);
  dialogo.append(
    fotoProducto(producto, { clase: 'hoja__foto', conTexto: true }),
    crear(
      'button',
      {
        clase: 'boton boton--icono hoja__cerrar',
        attrs: { type: 'button', 'aria-label': 'Cerrar detalle' },
        on: { click: () => dialogo.close() },
      },
      [icono('cerrar')],
    ),
    crear('div', { clase: 'hoja__cuerpo' }, [
      crear('div', {}, [
        producto.etiqueta ? crear('span', { clase: 'pastilla pastilla--suave', texto: producto.etiqueta }) : null,
        crear('h2', { clase: 'hoja__titulo', texto: producto.nombre, attrs: { id: 'hoja-titulo' } }),
        crear('p', { clase: 'hoja__precio' }, [
          producto.disponible
            ? crear('strong', { texto: textoPrecio(producto) })
            : crear('span', { clase: 'pastilla pastilla--gris', texto: 'Agotado hoy' }),
          producto.unidad && producto.disponible ? crear('span', { texto: producto.unidad }) : null,
        ]),
      ]),
      producto.descripcion ? crear('p', { clase: 'hoja__descripcion', texto: producto.descripcion }) : null,
      ...grupos.map((grupo) => bloqueGrupo(producto, grupo)),
      crear('p', { clase: 'hoja__nota' }, [icono('campana', { tamano: 18 }), 'Para ordenar, pídeselo a tu mesero.']),
    ]),
  );
  dialogo.showModal();
  dialogo.scrollTop = 0;
}