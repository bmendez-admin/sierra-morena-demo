export const MENSAJES = Object.freeze({
  CARGA: 'No pudimos cargar la información. Revisa tu conexión e intenta de nuevo.',
  RED: 'Sin conexión a internet. Revisa tu señal e intenta de nuevo.',
  MESA_INVALIDA: 'Este código QR no corresponde a una mesa. Pide ayuda al personal.',
  LIMITE: 'Ya avisamos al mesero. Espera un momento antes de volver a intentarlo.',
  DATOS: 'La solicitud no es válida.',
  FUENTE_NO_DISPONIBLE: 'La fuente de datos configurada todavía no está disponible.',
  CREDENCIALES: 'Correo o contraseña incorrectos.',
  NO_AUTORIZADO: 'Tu sesión terminó o no tienes permiso para esta acción. Inicia sesión de nuevo.',
  MESA_NO_DISPONIBLE: 'La mesa no está disponible. Actualiza la pantalla e intenta de nuevo.',
  CUENTA_NO_ENCONTRADA: 'No encontramos esa cuenta. Actualiza la pantalla.',
  CUENTA_CERRADA: 'Esta cuenta ya está cerrada.',
  CUENTA_VACIA: 'La cuenta no tiene platillos para cobrar.',
  CUENTA_CON_PEDIDOS: 'La cuenta ya tiene pedidos enviados a cocina; no se puede cancelar.',
  RONDA_NO_DISPONIBLE: 'La ronda cambió de estado. La pantalla ya se actualizó.',
  PRODUCTO_AGOTADO: 'Uno de los platillos o de sus opciones se agotó. Revisa la ronda.',
  DESCONOCIDO: 'Algo salió mal. Intenta de nuevo.',
});

export class ErrorApp extends Error {
  constructor(codigo, detalle = {}) {
    super(MENSAJES[codigo] ?? MENSAJES.DESCONOCIDO);
    this.name = 'ErrorApp';
    this.codigo = MENSAJES[codigo] ? codigo : 'DESCONOCIDO';
    this.detalle = detalle;
  }
}

export function aErrorApp(error) {
  if (error instanceof ErrorApp) return error;
  console.error(error);
  return new ErrorApp('DESCONOCIDO');
}