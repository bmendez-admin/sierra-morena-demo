export const MENSAJES = Object.freeze({
  CARGA: 'No pudimos cargar la información. Revisa tu conexión e intenta de nuevo.',
  RED: 'Sin conexión a internet. Revisa tu señal e intenta de nuevo.',
  MESA_INVALIDA: 'Este código QR no corresponde a una mesa. Pide ayuda al personal.',
  LIMITE: 'Ya avisamos al mesero. Espera un momento antes de volver a intentarlo.',
  DATOS: 'La solicitud no es válida.',
  FUENTE_NO_DISPONIBLE: 'La fuente de datos configurada todavía no está disponible.',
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