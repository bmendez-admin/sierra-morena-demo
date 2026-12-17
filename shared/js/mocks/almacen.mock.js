const CLAVE = 'sierra-morena:mock-db:v1';
const oyentes = new Set();
let memoria = null;

function estadoInicial() {
  return { version: 1, mesas: {}, cuentas: [], avisos: [] };
}

export function leerAlmacen() {
  try {
    const texto = window.localStorage.getItem(CLAVE);
    return texto ? { ...estadoInicial(), ...JSON.parse(texto) } : estadoInicial();
  } catch {
    return memoria ?? estadoInicial();
  }
}

function notificar() {
  for (const oyente of oyentes) oyente();
}

export function modificarAlmacen(transformar) {
  const estado = structuredClone(leerAlmacen());
  const resultado = transformar(estado);
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(estado));
  } catch {
    memoria = estado;
  }
  notificar();
  return resultado;
}

export function suscribirAlmacen(oyente) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function reiniciarAlmacen() {
  memoria = null;
  try {
    window.localStorage.removeItem(CLAVE);
  } finally {
    notificar();
  }
}

export function nuevoId(prefijo) {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

window.addEventListener('storage', (evento) => {
  if (evento.key === CLAVE || evento.key === null) notificar();
});