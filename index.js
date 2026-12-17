import { listarMesasDemo } from './shared/js/mocks/catalogo.mock.js';
import { crear } from './shared/js/utils/dom.js';

const lista = document.getElementById('lista-mesas');

try {
  const mesas = await listarMesasDemo();
  lista.append(
    ...mesas.map((mesa) =>
      crear('li', {}, [
        crear('a', { texto: `Mesa ${mesa.numero}`, attrs: { href: `menu/?mesa=${encodeURIComponent(mesa.token_qr)}` } }),
      ]),
    ),
  );
} catch {
  lista.append(crear('li', { texto: 'No se pudieron cargar las mesas de prueba.' }));
}