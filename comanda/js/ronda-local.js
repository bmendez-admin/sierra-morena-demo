const PREFIJO = 'sierra-morena:ronda:';

function clave(cuentaId) {
  return `${PREFIJO}${cuentaId}`;
}

export function leerRonda(cuentaId) {
  try {
    const texto = window.sessionStorage.getItem(clave(cuentaId));
    const ronda = texto ? JSON.parse(texto) : [];
    return Array.isArray(ronda) ? ronda : [];
  } catch {
    return [];
  }
}

function guardarRonda(cuentaId, ronda) {
  try {
    if (ronda.length === 0) window.sessionStorage.removeItem(clave(cuentaId));
    else window.sessionStorage.setItem(clave(cuentaId), JSON.stringify(ronda));
  } catch {
    return;
  }
}

export function agregarARonda(cuentaId, partida) {
  const ronda = leerRonda(cuentaId);
  ronda.push({ ...partida, local_id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` });
  guardarRonda(cuentaId, ronda);
  return ronda;
}

export function quitarDeRonda(cuentaId, localId) {
  const ronda = leerRonda(cuentaId).filter((partida) => partida.local_id !== localId);
  guardarRonda(cuentaId, ronda);
  return ronda;
}

export function vaciarRonda(cuentaId) {
  guardarRonda(cuentaId, []);
}

export function resumenRonda(ronda) {
  return ronda.reduce(
    (resumen, partida) => ({
      piezas: resumen.piezas + partida.cantidad,
      total: resumen.total + partida.cantidad * partida.precio_unitario,
    }),
    { piezas: 0, total: 0 },
  );
}

export function aPartidasNuevas(ronda) {
  return ronda.map(({ producto_id, opcion_ids, cantidad, nota }) => ({ producto_id, opcion_ids, cantidad, nota }));
}