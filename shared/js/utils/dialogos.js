import { crear, vaciar } from './dom.js';

export function abrirFormulario(dialogo, { titulo, texto, campos = [], cancelar = 'Cancelar', confirmar, peligro = false, leer = () => true }) {
  vaciar(dialogo);
  const idTitulo = `${dialogo.id}-titulo`;
  dialogo.setAttribute('aria-labelledby', idTitulo);
  const formulario = crear('form', { attrs: { method: 'dialog', novalidate: true } }, [
    crear('h2', { clase: 'dialogo__titulo', texto: titulo, attrs: { id: idTitulo } }),
    texto ? crear('p', { clase: 'dialogo__texto', texto }) : null,
    ...campos,
    crear('div', { clase: 'dialogo__acciones' }, [
      crear('button', { clase: 'boton boton--fantasma', texto: cancelar, attrs: { value: 'cancelar', formnovalidate: true } }),
      crear('button', {
        clase: `boton ${peligro ? 'boton--peligro' : 'boton--primario'}`,
        texto: confirmar,
        attrs: { value: 'confirmar', autofocus: campos.length === 0 },
      }),
    ]),
  ]);
  dialogo.append(formulario);
  dialogo.returnValue = '';
  return new Promise((resolver) => {
    let valor = null;
    formulario.addEventListener('submit', (evento) => {
      if (evento.submitter?.value !== 'confirmar') return;
      const leido = leer(formulario);
      if (leido === undefined || leido === null || leido === false) {
        evento.preventDefault();
        return;
      }
      valor = leido;
    });
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'confirmar' ? valor : null), { once: true });
    dialogo.showModal();
  });
}

export async function confirmarAccion(dialogo, opciones) {
  return (await abrirFormulario(dialogo, opciones)) === true;
}