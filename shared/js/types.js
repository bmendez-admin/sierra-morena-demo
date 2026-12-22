/** @typedef {'dueno'|'mesero'|'cocina'} Rol */
/** @typedef {'libre'|'ocupada'|'por_cobrar'|'por_limpiar'} EstadoMesa */
/** @typedef {'pendiente'|'en_preparacion'|'lista'|'entregada'} EstadoRonda */
/** @typedef {'llamar_mesero'|'pedir_cuenta'} TipoAviso */

/** @typedef {{ id: string, nombre: string, precio_extra: number, disponible: boolean, orden: number }} Opcion */
/** @typedef {{ id: string, nombre: string, seleccion: 'unica'|'multiple', requerido: boolean, orden: number, opciones: Opcion[] }} GrupoOpciones */
/** @typedef {{ id: string, categoria_id: string, nombre: string, descripcion: string|null, precio_base: number, unidad: string|null, foto_url: string|null, etiqueta: string|null, disponible: boolean, orden: number, grupos: GrupoOpciones[] }} Producto */
/** @typedef {{ id: string, nombre: string, orden: number, productos: Producto[] }} Categoria */

/** @typedef {{ tipo: string, url: string }} RedSocial */
/** @typedef {{ nombre: string, horario: string|null, telefono: string|null, whatsapp: string|null, direccion: string|null, redes: RedSocial[], url_resenas: string|null }} Negocio */
/** @typedef {{ numero: number }} MesaPublica */

/** @typedef {{ id: string, nombre: string, correo: string, rol: Rol }} Sesion */
/** @typedef {{ id: string, numero: number, estado: EstadoMesa, cuenta_id: string|null, personas: number|null, abierta_en: string|null, total: number, mesero: string|null, rondas_listas: number, avisos: TipoAviso[] }} MesaResumen */
/** @typedef {{ id: string, cliente_nombre: string, abierta_en: string, total: number, mesero: string, rondas_listas: number }} ParaLlevarResumen */
/** @typedef {{ producto_id: string, opcion_ids: string[], cantidad: number, nota: string|null }} PartidaNueva */
/** @typedef {{ id: string, nombre: string, cantidad: number, precio_unitario: number, opciones: string[], nota: string|null, estado: 'activa'|'cancelada' }} Partida */
/** @typedef {{ id: string, numero: number, estado: EstadoRonda, enviada_en: string, iniciada_en: string|null, lista_en: string|null, entregada_en: string|null, partidas: Partida[] }} Ronda */
/** @typedef {'efectivo'|'tarjeta'} MetodoPago */
/** @typedef {{ id: string, tipo: 'mesa'|'llevar', mesa_id: string|null, mesa_numero: number|null, cliente_nombre: string|null, mesero: string, personas: number|null, estado: 'abierta'|'cerrada'|'cancelada', abierta_en: string, cerrada_en: string|null, metodo_pago: MetodoPago|null, subtotal: number, propina: number, total: number, rondas: Ronda[] }} Cuenta */
/** @typedef {{ ronda_id: string, cuenta_tipo: 'mesa'|'llevar', etiqueta: string, mesero: string, personas: number|null, numero_ronda: number, estado: EstadoRonda, enviada_en: string, iniciada_en: string|null, lista_en: string|null, partidas: Partida[] }} TicketCocina */
/** @typedef {{ id: string, mesa_numero: number, tipo: TipoAviso, creado_en: string }} Aviso */

/** @typedef {{ venta: number, tickets: number, ticket_promedio: number, comensales: number, propinas: number, para_llevar: number, venta_misma_dia_semana_pasada: number }} KpisDia */
/** @typedef {{ hora: number, venta: number }} VentaHora */
/** @typedef {{ producto: string, cantidad: number, venta: number }} TopProducto */

export {};