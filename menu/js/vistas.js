import { crear, icono, vaciar } from '../../shared/js/utils/dom.js';
import { textoPrecio } from '../../shared/js/utils/format.js';

const URL_SEGURA = /^https:\/\//i;
let observador = null;

function plural(palabra) {
  const texto = palabra.toLowerCase();
  if (texto.endsWith('ón')) return `${texto.slice(0, -2)}ones`;
  if (/[aeiouáéíóú]$/.test(texto)) return `${texto}s`;
  return `${texto}es`;
}

function unirOpciones(nombres) {
  const lista = nombres.map((nombre, indice) => (indice === 0 ? nombre : nombre.toLowerCase()));
  if (lista.length <= 1) return lista.join('');
  return `${lista.slice(0, -1).join(', ')} o ${lista.at(-1)}`;
}

export function resumenOpciones(producto) {
  const partes = producto.grupos
    .filter((grupo) => grupo.requerido && grupo.opciones.length > 0)
    .map((grupo) =>
      grupo.opciones.length <= 3
        ? unirOpciones(grupo.opciones.map((opcion) => opcion.nombre))
        : `${grupo.opciones.length} ${plural(grupo.nombre)}`,
    );
  return partes.length > 0 ? partes.join(' · ') : producto.descripcion;
}

export function fotoProducto(producto, { clase, conTexto }) {
  if (producto.foto_url) {
    return crear('img', {
      clase,
      attrs: { src: producto.foto_url, alt: producto.nombre, loading: 'lazy', decoding: 'async' },
    });
  }
  return crear('span', { clase, attrs: { role: 'img', 'aria-label': `Foto de ${producto.nombre} pendiente` } }, [
    icono('imagen', { tamano: conTexto ? 30 : 24 }),
    conTexto ? crear('span', { texto: 'Foto del platillo' }) : null,
  ]);
}

function precioProducto(producto) {
  if (!producto.disponible) return crear('span', { clase: 'pastilla pastilla--gris', texto: 'Agotado hoy' });
  return crear('span', { clase: 'producto__precio' }, [
    crear('strong', { texto: textoPrecio(producto) }),
    producto.unidad ? crear('span', { texto: producto.unidad }) : null,
  ]);
}

function tarjetaProducto(producto, alAbrir) {
  const destacado = Boolean(producto.etiqueta);
  const clases = ['producto', destacado && 'producto--destacado', !producto.disponible && 'producto--agotado']
    .filter(Boolean)
    .join(' ');
  const resumen = resumenOpciones(producto);
  return crear(
    'button',
    { clase: clases, attrs: { type: 'button', 'aria-haspopup': 'dialog' }, on: { click: () => alAbrir(producto) } },
    [
      fotoProducto(producto, { clase: 'producto__foto', conTexto: destacado }),
      crear('span', { clase: 'producto__cuerpo' }, [
        crear('span', { clase: 'producto__fila' }, [
          crear('span', { clase: 'producto__nombre', texto: producto.nombre }),
          destacado ? crear('span', { clase: 'pastilla pastilla--suave', texto: producto.etiqueta }) : null,
        ]),
        resumen ? crear('span', { clase: 'producto__resumen', texto: resumen }) : null,
        precioProducto(producto),
      ]),
    ],
  );
}

function seccionCategoria(categoria, alAbrir) {
  const idTitulo = `titulo-${categoria.id}`;
  return crear('section', { clase: 'seccion', attrs: { id: `cat-${categoria.id}`, 'aria-labelledby': idTitulo } }, [
    crear('h2', { clase: 'seccion__titulo', texto: categoria.nombre, attrs: { id: idTitulo } }),
    ...categoria.productos.map((producto) => tarjetaProducto(producto, alAbrir)),
  ]);
}

function valorNegocio(valor, href) {
  if (!valor) return crear('span', { clase: 'negocio__valor negocio__valor--pendiente', texto: 'Por confirmar' });
  if (href) return crear('a', { clase: 'negocio__valor', texto: valor, attrs: { href, rel: 'noopener', target: '_blank' } });
  return crear('span', { clase: 'negocio__valor', texto: valor });
}

function filaNegocio(nombreIcono, etiqueta, valor, href = null) {
  return crear('li', { clase: 'negocio__fila' }, [
    icono(nombreIcono, { tamano: 18 }),
    crear('span', {}, [crear('span', { clase: 'negocio__etiqueta', texto: etiqueta }), valorNegocio(valor, href)]),
  ]);
}

function soloDigitos(texto) {
  return String(texto ?? '').replace(/\D/g, '');
}

function seccionNegocio(negocio) {
  const telefono = soloDigitos(negocio.telefono);
  const whatsapp = soloDigitos(negocio.whatsapp);
  const resenas = URL_SEGURA.test(negocio.url_resenas ?? '') ? negocio.url_resenas : null;
  const redes = (negocio.redes ?? []).filter((red) => URL_SEGURA.test(red.url ?? ''));
  return crear('section', { clase: 'negocio', attrs: { 'aria-labelledby': 'titulo-negocio' } }, [
    crear('h2', { clase: 'seccion__titulo', texto: 'Visítanos', attrs: { id: 'titulo-negocio' } }),
    crear('ul', { clase: 'negocio__lista' }, [
      filaNegocio('reloj', 'Horario', negocio.horario),
      filaNegocio('ubicacion', 'Dirección', negocio.direccion),
      filaNegocio('telefono', 'Teléfono', negocio.telefono, telefono ? `tel:${telefono}` : null),
      filaNegocio('telefono', 'WhatsApp', negocio.whatsapp, whatsapp ? `https://wa.me/${whatsapp}` : null),
      filaNegocio('estrella', 'Reseñas', resenas ? 'Déjanos tu reseña en Google' : null, resenas),
      ...redes.map((red) => filaNegocio('estrella', red.tipo, red.url, red.url)),
    ]),
  ]);
}

export function renderEsqueleto({ estado, nav, contenido, barra }) {
  vaciar(estado);
  estado.append(crear('span', { clase: 'esqueleto esqueleto--pastilla' }));
  vaciar(nav);
  nav.append(
    crear('div', { clase: 'categorias__lista', attrs: { 'aria-hidden': 'true' } }, [
      ...Array.from({ length: 5 }, () => crear('span', { clase: 'esqueleto esqueleto--chip' })),
    ]),
  );
  vaciar(barra);
  vaciar(contenido);
  contenido.setAttribute('aria-busy', 'true');
  contenido.append(
    crear('p', { clase: 'sr-only', texto: 'Cargando menú…' }),
    ...Array.from({ length: 2 }, () =>
      crear('div', { clase: 'seccion', attrs: { 'aria-hidden': 'true' } }, [
        crear('span', { clase: 'esqueleto esqueleto--titulo' }),
        crear('span', { clase: 'esqueleto esqueleto--tarjeta' }),
        crear('span', { clase: 'esqueleto esqueleto--tarjeta' }),
      ]),
    ),
  );
}

export function renderEncabezado(nodo, mesa) {
  vaciar(nodo);
  nodo.append(
    mesa
      ? crear('span', { clase: 'pastilla pastilla--acento', texto: `Mesa ${mesa.numero}` })
      : crear('span', { clase: 'pastilla pastilla--contorno', texto: 'Modo consulta' }),
    crear('span', { clase: 'pastilla pastilla--contorno', texto: 'Datos de ejemplo' }),
  );
}

export function renderNavegacion(nav, menu) {
  vaciar(nav);
  const lista = crear('ul', { clase: 'categorias__lista' });
  for (const categoria of menu) {
    lista.append(
      crear('li', {}, [
        crear('button', {
          clase: 'categoria-chip',
          texto: categoria.nombre,
          attrs: { type: 'button', 'aria-controls': `cat-${categoria.id}` },
          datos: { objetivo: `cat-${categoria.id}` },
          on: {
            click: () => document.getElementById(`cat-${categoria.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
          },
        }),
      ]),
    );
  }
  nav.append(lista);
}

function marcarActiva(nav, idSeccion) {
  const lista = nav.querySelector('.categorias__lista');
  let activa = null;
  for (const chip of nav.querySelectorAll('.categoria-chip')) {
    const coincide = chip.dataset.objetivo === idSeccion;
    if (coincide) {
      chip.setAttribute('aria-current', 'true');
      activa = chip;
    } else {
      chip.removeAttribute('aria-current');
    }
  }
  if (activa && lista) {
    lista.scrollTo({ left: activa.offsetLeft - lista.clientWidth / 2 + activa.clientWidth / 2, behavior: 'smooth' });
  }
}

export function seguirCategorias(nav, contenido) {
  observador?.disconnect();
  const secciones = contenido.querySelectorAll('.seccion[id]');
  if (secciones.length === 0) return;
  const visibles = new Set();
  marcarActiva(nav, secciones[0].id);
  observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) visibles.add(entrada.target.id);
        else visibles.delete(entrada.target.id);
      }
      const primera = [...secciones].find((seccion) => visibles.has(seccion.id));
      if (primera) marcarActiva(nav, primera.id);
    },
    { rootMargin: '-80px 0px -65% 0px' },
  );
  for (const seccion of secciones) observador.observe(seccion);
}

export function renderMenu(contenido, menu, negocio, alAbrir) {
  vaciar(contenido);
  contenido.removeAttribute('aria-busy');
  const categorias = menu.filter((categoria) => categoria.productos.length > 0);
  if (categorias.length === 0) {
    contenido.append(
      crear('div', { clase: 'estado' }, [
        crear('span', { clase: 'estado__icono' }, [icono('recibo', { tamano: 26 })]),
        crear('p', { clase: 'estado__titulo', texto: 'El menú no está disponible por ahora' }),
        crear('p', { texto: 'Pide la carta a tu mesero.' }),
      ]),
    );
    return;
  }
  contenido.append(
    ...categorias.map((categoria) => seccionCategoria(categoria, alAbrir)),
    seccionNegocio(negocio),
    crear('p', { clase: 'nota', texto: 'Precios de ejemplo, por confirmar con el restaurante.' }),
  );
}

export function renderError({ estado, nav, contenido, barra }, error, alReintentar) {
  observador?.disconnect();
  vaciar(estado);
  vaciar(nav);
  vaciar(barra);
  vaciar(contenido);
  contenido.removeAttribute('aria-busy');
  contenido.append(
    crear('div', { clase: 'estado', attrs: { role: 'alert' } }, [
      crear('span', { clase: 'estado__icono' }, [icono('alerta', { tamano: 26 })]),
      crear('p', { clase: 'estado__titulo', texto: 'No pudimos cargar el menú' }),
      crear('p', { texto: error.message }),
      crear('button', { clase: 'boton boton--primario', attrs: { type: 'button' }, on: { click: alReintentar } }, [
        icono('reintentar', { tamano: 18 }),
        'Reintentar',
      ]),
    ]),
  );
}