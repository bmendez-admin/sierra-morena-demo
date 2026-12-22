import { ErrorApp } from '../errores.js';
import { LIMITES, cantidadValida, normalizarNota, validarSeleccion } from '../datos/partidas.js';
import { leerAlmacen, modificarAlmacen, nuevoId } from './almacen.mock.js';
import { requerirRol } from './auth.mock.js';
import { esperar, menuNormalizado, mesasConfiguradas } from './catalogo.mock.js';

const ROLES = ['mesero', 'dueno'];
const METODOS = new Set(['efectivo', 'tarjeta']);
const LATENCIA_ACCION = 250;

function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

function calcularSubtotal(cuenta) {
  return redondear(
    cuenta.rondas
      .flatMap((ronda) => ronda.partidas)
      .filter((partida) => partida.estado === 'activa')
      .reduce((suma, partida) => suma + partida.cantidad * partida.precio_unitario, 0),
  );
}

function cuentaPublica(cuenta) {
  return structuredClone({
    id: cuenta.id,
    tipo: cuenta.tipo,
    mesa_id: cuenta.mesa_id,
    mesa_numero: cuenta.mesa_numero,
    cliente_nombre: cuenta.cliente_nombre,
    mesero: cuenta.mesero,
    personas: cuenta.personas,
    estado: cuenta.estado,
    abierta_en: cuenta.abierta_en,
    cerrada_en: cuenta.cerrada_en,
    metodo_pago: cuenta.metodo_pago,
    subtotal: cuenta.subtotal,
    propina: cuenta.propina,
    total: cuenta.total,
    rondas: cuenta.rondas,
  });
}

function rondasListas(cuenta) {
  return cuenta ? cuenta.rondas.filter((ronda) => ronda.estado === 'lista').length : 0;
}

function buscarCuentaAbierta(estado, cuentaId) {
  const cuenta = estado.cuentas.find((registro) => registro.id === cuentaId);
  if (!cuenta) throw new ErrorApp('CUENTA_NO_ENCONTRADA');
  if (cuenta.estado !== 'abierta') throw new ErrorApp('CUENTA_CERRADA');
  return cuenta;
}

function crearCuenta(sesion, datos) {
  return {
    id: nuevoId('cta'),
    mesero_id: sesion.id,
    mesero: sesion.nombre,
    estado: 'abierta',
    abierta_en: new Date().toISOString(),
    cerrada_en: null,
    metodo_pago: null,
    subtotal: 0,
    propina: 0,
    total: 0,
    rondas: [],
    ...datos,
  };
}

export async function listarMesas() {
  requerirRol(ROLES);
  const mesas = await mesasConfiguradas();
  await esperar(120);
  const estado = leerAlmacen();
  return mesas.map((mesa) => {
    const cuenta = estado.cuentas.find((registro) => registro.mesa_id === mesa.id && registro.estado === 'abierta');
    const avisos = [
      ...new Set(
        estado.avisos.filter((aviso) => aviso.mesa_id === mesa.id && aviso.estado === 'pendiente').map((aviso) => aviso.tipo),
      ),
    ];
    return {
      id: mesa.id,
      numero: mesa.numero,
      estado: estado.mesas[mesa.id]?.estado ?? 'libre',
      cuenta_id: cuenta?.id ?? null,
      personas: cuenta?.personas ?? null,
      abierta_en: cuenta?.abierta_en ?? null,
      total: cuenta?.subtotal ?? 0,
      mesero: cuenta?.mesero ?? null,
      rondas_listas: rondasListas(cuenta),
      avisos,
    };
  });
}

export async function listarParaLlevar() {
  requerirRol(ROLES);
  await esperar(120);
  return leerAlmacen()
    .cuentas.filter((cuenta) => cuenta.tipo === 'llevar' && cuenta.estado === 'abierta')
    .sort((a, b) => a.abierta_en.localeCompare(b.abierta_en))
    .map((cuenta) => ({
      id: cuenta.id,
      cliente_nombre: cuenta.cliente_nombre,
      abierta_en: cuenta.abierta_en,
      total: cuenta.subtotal,
      mesero: cuenta.mesero,
      rondas_listas: rondasListas(cuenta),
    }));
}

export async function obtenerCuenta(cuentaId) {
  requerirRol(ROLES);
  await esperar(120);
  const cuenta = leerAlmacen().cuentas.find((registro) => registro.id === cuentaId);
  if (!cuenta) throw new ErrorApp('CUENTA_NO_ENCONTRADA');
  return cuentaPublica(cuenta);
}

export async function abrirCuenta(mesaId, personas) {
  const sesion = requerirRol(ROLES);
  if (!Number.isInteger(personas) || personas < 1 || personas > 20) throw new ErrorApp('DATOS');
  const mesa = (await mesasConfiguradas()).find((registro) => registro.id === mesaId);
  if (!mesa) throw new ErrorApp('DATOS');
  await esperar(LATENCIA_ACCION);
  return modificarAlmacen((estado) => {
    const ocupada = estado.cuentas.some((cuenta) => cuenta.mesa_id === mesaId && cuenta.estado === 'abierta');
    if (ocupada || (estado.mesas[mesaId]?.estado ?? 'libre') !== 'libre') throw new ErrorApp('MESA_NO_DISPONIBLE');
    const cuenta = crearCuenta(sesion, { tipo: 'mesa', mesa_id: mesa.id, mesa_numero: mesa.numero, cliente_nombre: null, personas });
    estado.cuentas.push(cuenta);
    estado.mesas[mesaId] = { estado: 'ocupada' };
    return cuentaPublica(cuenta);
  });
}

export async function abrirParaLlevar(clienteNombre) {
  const sesion = requerirRol(ROLES);
  const nombre = String(clienteNombre ?? '').trim().replace(/\s+/g, ' ');
  if (nombre.length < 1 || nombre.length > 40) throw new ErrorApp('DATOS');
  await esperar(LATENCIA_ACCION);
  return modificarAlmacen((estado) => {
    const cuenta = crearCuenta(sesion, { tipo: 'llevar', mesa_id: null, mesa_numero: null, cliente_nombre: nombre, personas: null });
    estado.cuentas.push(cuenta);
    return cuentaPublica(cuenta);
  });
}

export async function agregarRonda(cuentaId, partidasNuevas) {
  requerirRol(ROLES);
  if (!Array.isArray(partidasNuevas) || partidasNuevas.length === 0 || partidasNuevas.length > LIMITES.PARTIDAS_MAX) {
    throw new ErrorApp('DATOS');
  }
  const productos = new Map((await menuNormalizado()).flatMap((categoria) => categoria.productos).map((producto) => [producto.id, producto]));
  const partidas = partidasNuevas.map((nueva) => {
    if (!cantidadValida(nueva?.cantidad)) throw new ErrorApp('DATOS');
    const producto = productos.get(nueva.producto_id);
    const resultado = validarSeleccion(producto, Array.isArray(nueva.opcion_ids) ? nueva.opcion_ids : []);
    if (!resultado.valida) throw new ErrorApp(resultado.motivo === 'PRODUCTO_AGOTADO' ? 'PRODUCTO_AGOTADO' : 'DATOS');
    return {
      id: nuevoId('ptd'),
      producto_id: producto.id,
      nombre: producto.nombre,
      cantidad: nueva.cantidad,
      precio_unitario: resultado.precio_unitario,
      opciones: resultado.opciones.map((opcion) => opcion.nombre),
      nota: normalizarNota(nueva.nota),
      estado: 'activa',
    };
  });
  await esperar(LATENCIA_ACCION);
  return modificarAlmacen((estado) => {
    const cuenta = buscarCuentaAbierta(estado, cuentaId);
    const ronda = {
      id: nuevoId('rnd'),
      numero: cuenta.rondas.length + 1,
      estado: 'pendiente',
      enviada_en: new Date().toISOString(),
      iniciada_en: null,
      lista_en: null,
      entregada_en: null,
      partidas,
    };
    cuenta.rondas.push(ronda);
    cuenta.subtotal = calcularSubtotal(cuenta);
    cuenta.total = cuenta.subtotal;
    return structuredClone(ronda);
  });
}

export async function cerrarCuenta(cuentaId, { metodo, propina }) {
  const sesion = requerirRol(ROLES);
  const propinaNumero = redondear(Number(propina));
  if (!METODOS.has(metodo) || !Number.isFinite(propinaNumero) || propinaNumero < 0) throw new ErrorApp('DATOS');
  await esperar(LATENCIA_ACCION);
  return modificarAlmacen((estado) => {
    const cuenta = buscarCuentaAbierta(estado, cuentaId);
    const subtotal = calcularSubtotal(cuenta);
    if (subtotal <= 0) throw new ErrorApp('CUENTA_VACIA');
    if (propinaNumero > subtotal) throw new ErrorApp('DATOS');
    Object.assign(cuenta, {
      estado: 'cerrada',
      cerrada_en: new Date().toISOString(),
      metodo_pago: metodo,
      subtotal,
      propina: propinaNumero,
      total: redondear(subtotal + propinaNumero),
      cerrada_por: sesion.id,
    });
    if (cuenta.mesa_id) {
      estado.mesas[cuenta.mesa_id] = { estado: 'por_limpiar' };
      for (const aviso of estado.avisos) {
        if (aviso.mesa_id === cuenta.mesa_id && aviso.estado === 'pendiente') {
          aviso.estado = 'atendido';
          aviso.atendido_por = sesion.id;
        }
      }
    }
    return cuentaPublica(cuenta);
  });
}

export async function cancelarCuentaVacia(cuentaId) {
  requerirRol(ROLES);
  await esperar(LATENCIA_ACCION);
  modificarAlmacen((estado) => {
    const cuenta = buscarCuentaAbierta(estado, cuentaId);
    if (cuenta.rondas.length > 0) throw new ErrorApp('CUENTA_CON_PEDIDOS');
    cuenta.estado = 'cancelada';
    cuenta.cerrada_en = new Date().toISOString();
    if (cuenta.mesa_id) estado.mesas[cuenta.mesa_id] = { estado: 'libre' };
  });
}

export async function liberarMesa(mesaId) {
  requerirRol(ROLES);
  await esperar(LATENCIA_ACCION);
  modificarAlmacen((estado) => {
    if (estado.mesas[mesaId]?.estado !== 'por_limpiar') throw new ErrorApp('MESA_NO_DISPONIBLE');
    estado.mesas[mesaId] = { estado: 'libre' };
  });
}

export async function entregarRonda(rondaId) {
  requerirRol(ROLES);
  if (typeof rondaId !== 'string') throw new ErrorApp('DATOS');
  await esperar(LATENCIA_ACCION);
  return modificarAlmacen((estado) => {
    const cuenta = estado.cuentas.find((registro) => registro.estado === 'abierta' && registro.rondas.some((ronda) => ronda.id === rondaId));
    const ronda = cuenta?.rondas.find((registro) => registro.id === rondaId);
    if (!ronda || ronda.estado !== 'lista') throw new ErrorApp('RONDA_NO_DISPONIBLE');
    ronda.estado = 'entregada';
    ronda.entregada_en = new Date().toISOString();
    return structuredClone(ronda);
  });
}