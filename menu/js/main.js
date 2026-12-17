import { obtenerMenu, obtenerNegocio, resolverMesa } from '../../shared/js/api/catalogo.js';
import { aErrorApp } from '../../shared/js/errores.js';
import { montarAcciones } from './acciones.js';
import { abrirDetalle, prepararHoja } from './detalle.js';
import { renderEncabezado, renderError, renderEsqueleto, renderMenu, renderNavegacion, seguirCategorias } from './vistas.js';

const nodos = {
  estado: document.getElementById('encabezado-estado'),
  nav: document.getElementById('categorias'),
  contenido: document.getElementById('contenido'),
  barra: document.getElementById('barra-acciones'),
  hoja: document.getElementById('hoja-detalle'),
  confirmar: document.getElementById('dialogo-confirmar'),
};

function leerToken() {
  return new URLSearchParams(window.location.search).get('mesa');
}

async function iniciar() {
  const token = leerToken();
  renderEsqueleto(nodos);
  try {
    const [menu, negocio, mesa] = await Promise.all([obtenerMenu(), obtenerNegocio(), resolverMesa(token)]);
    renderEncabezado(nodos.estado, mesa);
    renderNavegacion(nodos.nav, menu);
    renderMenu(nodos.contenido, menu, negocio, (producto) => abrirDetalle(nodos.hoja, producto));
    seguirCategorias(nodos.nav, nodos.contenido);
    montarAcciones(nodos.barra, { token, mesa, dialogo: nodos.confirmar });
  } catch (error) {
    renderError(nodos, aErrorApp(error), iniciar);
  }
}

prepararHoja(nodos.hoja);
iniciar();