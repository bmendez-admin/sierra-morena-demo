# Diccionario Técnico de Funciones — Sierra Morena

Bibliografía acumulativa de todas las funciones del proyecto: nombre exacto, ubicación, propósito y justificación.

> **Última actualización:** 21 de diciembre de 2026. Menú QR, Comanda y Cocina implementados. Supabase creado: esquema, seguridad y funciones RPC implementadas y probadas. El Menú QR lee el catálogo de Supabase.
>
> **Convención:** ✳️ = exportada (interfaz pública del módulo). Sin marca = interna del archivo.

---

## 1. Configuración y errores

### `shared/js/config.js` · `config.example.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `CONFIG` | Objeto congelado con `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `FUENTE_DATOS` (objeto por módulo: `catalogo`, `avisos`, `auth`, `comanda`, `cocina`), `ZONA_HORARIA`, `RUTA_DATOS`, `MOCK_LATENCIA_MS`, `AVISO_ESPERA_SEG`, `COCINA_AMBAR_MIN`, `COCINA_ROJO_MIN`, `COCINA_DESHACER_SEG`, `INTERVALO_REFRESCO_MS` | Ningún valor fijo en el código; `Object.freeze` evita modificaciones accidentales. `RUTA_DATOS` usa `import.meta.url`. Publishable key en lugar de anon (21 dic) porque Supabase retira las llaves anon |

### `shared/js/errores.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `MENSAJES` | Diccionario código → mensaje para el usuario (CARGA, RED, MESA_INVALIDA, LIMITE, DATOS, FUENTE_NO_DISPONIBLE, CREDENCIALES, NO_AUTORIZADO, MESA_NO_DISPONIBLE, CUENTA_NO_ENCONTRADA, CUENTA_CERRADA, CUENTA_VACIA, CUENTA_CON_PEDIDOS, RONDA_NO_DISPONIBLE, PRODUCTO_AGOTADO, DESCONOCIDO) | Mensajes en un solo lugar; nunca se muestra detalle técnico |
| ✳️ `ErrorApp` (clase) | Error con `codigo` y `detalle`; si el código no existe usa DESCONOCIDO | Las vistas deciden qué hacer por código, no por texto |
| ✳️ `aErrorApp(error)` | Convierte cualquier error en `ErrorApp`; los inesperados se registran en consola | Un único punto de manejo de errores |

### `shared/js/types.js`

Solo contratos JSDoc (`Sesion`, `MesaResumen` y `ParaLlevarResumen` con `rondas_listas`, `Ronda` con `entregada_en`, `TicketCocina` con `iniciada_en` y `lista_en`, `MetodoPago`, `Cuenta`, menú normalizado, etc.). No tiene funciones. Es la referencia de la forma de datos que deben respetar mocks y Supabase.

---

## 2. Datos y reglas de negocio (`shared/js/datos/`)

### `normalizar-menu.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `aClave(texto)` | Convierte un texto en clave estable (minúsculas, sin acentos, guiones) | IDs predecibles para productos y opciones desde `menu.json` |
| `exigir(condicion, mensaje)` | Lanza error de DATOS si la condición falla | Validación corta y legible |
| `normalizarOpcion(entrada, orden, grupoId)` | Acepta texto u objeto `{nombre, precio_extra, disponible, clave}` y devuelve la opción completa | Permite escribir el JSON de forma simple |
| `normalizarGrupo(grupo, orden, productoId)` | Normaliza un grupo (tamaño, carne…) con tipo de selección y si es requerido | Forma única para todos los grupos |
| `grupoIndicaciones(claves, catalogo, productoId, orden)` | Arma el grupo opcional "Indicaciones" desde el catálogo global | Las indicaciones se definen una vez y se reutilizan |
| `normalizarProducto(producto, orden, categoriaId, indicaciones)` | Normaliza un platillo con precio base, unidad, disponibilidad y grupos | Contrato de producto |
| ✳️ `normalizarMenu(fuente)` | Valida y convierte `menu.json` completo al contrato del menú | `menu.json` es la fuente única; el seed de Supabase saldrá del mismo archivo |

### `partidas.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `LIMITES` | Cantidad máx. 20, nota máx. 120 caracteres, 50 partidas por ronda | Límites en un solo lugar |
| ✳️ `precioUnitario(producto, opciones)` | Precio base + suma de precios extra | Cálculo único del precio |
| ✳️ `validarSeleccion(producto, opcionIds)` | Revisa agotados, duplicados, opciones ajenas, selección única y obligatorias; devuelve opciones elegidas y precio o el motivo del rechazo (`DATOS`, `PRODUCTO_AGOTADO`, `FALTAN_OPCIONES`) | Zero Trust: el servidor recalcula, el navegador no manda precios. La misma regla irá en la RPC `agregar_ronda` |
| ✳️ `normalizarNota(nota)` | Recorta espacios, une espacios repetidos y limita a 120 caracteres; vacío = `null` | Datos limpios y acotados |
| ✳️ `cantidadValida(cantidad)` | Entero entre 1 y 20 | Evita cantidades negativas o absurdas |

---

## 3. Utilidades (`shared/js/utils/`)

### `dom.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `icono(nombre, { tamano, clase })` | Crea un SVG de la colección interna de íconos (21 dic: `sonido`, `silencio`, `fuego`) | Sin dependencia de librerías de íconos |
| ✳️ `crear(etiqueta, opciones, hijos)` | Crea un elemento con clase, texto, atributos, `data-*` y eventos | Todo se pinta con `textContent`: protección contra XSS |
| ✳️ `agregar(nodo, ...hijos)` | `append` que ignora `null` y `undefined` | Evita que se pinte "null" como texto |
| ✳️ `vaciar(nodo)` | Quita todos los hijos | Re-render limpio |

### `format.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `formatearPrecio(valor)` | `$85` / `$85.50` en pesos mexicanos | Formato uniforme |
| `extremosGrupo(grupo)` | Precio extra mínimo y máximo de un grupo requerido | Base del rango de precio |
| ✳️ `rangoPrecio(producto)` | Precio mínimo y máximo posible | Mostrar "desde $85" |
| ✳️ `textoPrecio(producto)` | Texto del precio ("$70" o "desde $85") | Mismo texto en Menú QR y Comanda |
| ✳️ `precioOpcion(producto, grupo, opcion)` | Texto del precio de una opción ("+$25" o precio final) | Claridad en el selector |
| ✳️ `grupoVariaPrecio(grupo)` | Indica si las opciones del grupo cambian el precio | Mostrar precios solo cuando importan |
| ✳️ `formatearHora(fechaIso)` | Hora local "4:11 p.m." | Zona horaria de `CONFIG` |
| ✳️ `tiempoTranscurrido(fechaIso, ahora)` | "ahora", "12 min", "1 h 05 min" | Tiempos de mesa y avisos |
| `plural(palabra)` | Plural simple en español (carne → carnes, salsa → salsas) | Resúmenes como "7 carnes" |
| `unirOpciones(nombres)` | "Pierna, pollo o queso" | Resumen natural |
| ✳️ `resumenOpciones(producto)` | Resumen de grupos requeridos ("Mediano o grande · 7 carnes") o la descripción | Compartido por Menú QR y Comanda (movido desde `menu/js/vistas.js` el 17 dic) |

### `toast.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| `obtenerRegion()` | Crea una sola vez la región `aria-live` de avisos | Accesible para lectores de pantalla |
| `retirar(toast)` | Quita el aviso con animación, una sola vez | Evita retiros dobles |
| ✳️ `mostrarToast(mensaje, { tipo, duracion, accion })` | Mensaje temporal de éxito o error; `accion: { texto, alTocar }` agrega un botón (21 dic) | Permite "Deshacer" en Cocina |

### `dialogos.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `abrirFormulario(dialogo, { titulo, texto, campos, cancelar, confirmar, peligro, leer })` | Abre un `<dialog>` nativo con campos; `leer()` valida y devuelve el valor, o `null` si se cancela | Diálogos accesibles sin librería |
| ✳️ `confirmarAccion(dialogo, opciones)` | Confirmación sí/no sobre `abrirFormulario` | Acciones sensibles con confirmación |

---

### `shared/js/ui/` (21 dic)

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `rolPermitido(sesion, roles)` (`login.js`) | Indica si la sesión tiene uno de los roles | Mismo login para Comanda y Cocina |
| ✳️ `prepararLogin(formulario, { roles, sinAcceso, alEntrar })` (`login.js`) | Valida correo y contraseña, evita doble envío, rechaza roles no permitidos con el mensaje indicado | Antes vivía en `comanda/js/sesion.js` (eliminado) |
| ✳️ `ejecutarConBoton(boton, tarea, alFallar)` (`boton.js`) | Deshabilita el botón mientras corre la tarea y llama `alFallar` si falla | Evita doble envío en Comanda y Cocina |

---

## 4. Capa de acceso a datos (`shared/js/api/`)

Cada archivo tiene una función interna `fuente()` que usa `elegirFuente(modulo, FUENTES)` de `fuente.js`. Las vistas solo usan estas funciones.

### `fuente.js` (21 dic)

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `elegirFuente(dominio, fuentes)` | Devuelve el adaptador configurado en `CONFIG.FUENTE_DATOS[dominio]` o lanza `FUENTE_NO_DISPONIBLE` | Conectar módulo por módulo sin romper los demás |
| ✳️ `usaMocks()` | Indica si algún módulo sigue con datos simulados | `realtime.js` decide si escucha el almacén simulado |

| Archivo | Funciones ✳️ | Propósito |
| --- | --- | --- |
| `catalogo.js` | `obtenerMenu()`, `obtenerNegocio()`, `resolverMesa(token)` | Menú normalizado, datos del negocio y mesa del QR. Fuentes: `mock` y `supabase` |
| `avisos.js` | `crearAviso(token, tipo)`, `listarAvisosPendientes()`, `atenderAviso(avisoId)` | Avisos del comensal al mesero |
| `auth.js` | `iniciarSesion(correo, contrasena)`, `cerrarSesion()`, `sesionActual()` | Sesión del personal |
| `comanda.js` | `listarMesas()`, `listarParaLlevar()`, `obtenerCuenta(id)`, `abrirCuenta(mesaId, personas)`, `abrirParaLlevar(nombre)`, `agregarRonda(cuentaId, partidas)`, `cerrarCuenta(cuentaId, { metodo, propina })`, `cancelarCuentaVacia(cuentaId)`, `liberarMesa(mesaId)`, `entregarRonda(rondaId)` (21 dic) | Operación de mesas y cuentas |
| `cocina.js` (21 dic) | `listarTickets()`, `cambiarEstadoRonda(rondaId, estado)` | Pantalla de cocina |

### `shared/js/realtime.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| ✳️ `escucharCambios(alCambiar)` | Avisa cambios de datos agrupados en 80 ms; devuelve la función para dejar de escuchar | Escucha el almacén simulado mientras `usaMocks()`; el 23 dic se suma Supabase Realtime con la misma interfaz |

### `shared/js/supabase.js` (21 dic)

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| `crearCliente()` | Importa supabase-js 2.120.1 desde jsDelivr y crea el cliente con sesión en `sessionStorage` | Carga diferida: páginas en mock no descargan la librería. Sesión por pestaña (decisión 21 dic) |
| ✳️ `obtenerCliente()` | Cliente único reutilizable; si falla la carga, permite reintentar | Una sola instancia por página |
| `detalleError(codigo, error)` | Extrae `restanteSeg` del detalle de `LIMITE` | El botón del QR muestra la cuenta regresiva real |
| ✳️ `aErrorSupabase(error, respaldo)` | Convierte un error de Supabase en `ErrorApp` usando el mismo código que manda el servidor | Mensajes legibles; nunca detalle técnico |
| ✳️ `llamarRpc(nombre, parametros, respaldo)` | Llama una función RPC y devuelve sus datos o lanza `ErrorApp` | Punto único de acceso a Supabase |

### `shared/js/supabase/catalogo.supabase.js` (21 dic)

| Nombre | Propósito |
| --- | --- |
| ✳️ `obtenerMenu()` | RPC `obtener_menu`: menú con la misma forma que el mock |
| ✳️ `obtenerNegocio()` | RPC `obtener_negocio` |
| ✳️ `resolverMesa(token)` | Valida formato UUID y llama RPC `resolver_mesa`; `null` si no existe |

---

## 5. Mocks (`shared/js/mocks/`)

### `almacen.mock.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| `estadoInicial()` | `{ version, mesas, cuentas, avisos }` vacío | Punto de partida |
| ✳️ `leerAlmacen()` | Lee `sierra-morena:mock-db:v1` de `localStorage` (o memoria si falla) | Datos compartidos entre pestañas |
| `notificar()` | Llama a todos los oyentes | Refresco de vistas |
| ✳️ `modificarAlmacen(transformar)` | Copia, transforma, guarda y notifica; devuelve el resultado | Escrituras atómicas simuladas |
| ✳️ `suscribirAlmacen(oyente)` | Registra un oyente; devuelve cómo quitarlo | Base de `escucharCambios` |
| ✳️ `reiniciarAlmacen()` | Borra los datos simulados | Botón "Reiniciar datos de prueba" |
| ✳️ `nuevoId(prefijo)` | ID único con prefijo (`cta-`, `rnd-`, `ptd-`…) | IDs legibles en la demo |
| (oyente `storage`) | Notifica cuando otra pestaña cambia el almacén | Simula tiempo real entre pestañas del mismo perfil |

### `catalogo.mock.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `esperar(ms)` | Simula latencia de red |
| ✳️ `leerJSON(ruta)` | Lee un JSON de `data/` y lanza CARGA/RED si falla |
| ✳️ `menuNormalizado()` | `menu.json` normalizado (en caché) |
| ✳️ `mesasConfiguradas()` | Mesas de `mesas.json` con id `mesa-N` |
| ✳️ `obtenerMenu()` · `obtenerNegocio()` | Menú y negocio con latencia simulada |
| ✳️ `buscarMesaPorToken(token)` | Valida el formato UUID y busca la mesa |
| ✳️ `resolverMesa(token)` | Mesa pública del QR o MESA_INVALIDA |
| ✳️ `listarMesasDemo()` | Mesas con su token para el lanzador |

### `auth.mock.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `sesionActual()` | Sesión de `sessionStorage` o `null` |
| ✳️ `requerirRol(roles)` | Devuelve la sesión o lanza NO_AUTORIZADO |
| ✳️ `iniciarSesion(correo, contrasena)` | Valida contra `usuarios.json` y guarda la sesión |
| ✳️ `cerrarSesion()` | Borra la sesión |

### `avisos.mock.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `crearAviso(token, tipo)` | Valida token y tipo, aplica el límite de 60 s por tipo y mesa, y guarda el aviso |
| ✳️ `listarAvisosPendientes()` | Avisos pendientes ordenados por antigüedad (mesero/dueño) |
| ✳️ `atenderAviso(avisoId)` | Marca el aviso como atendido |

### `cocina.mock.js` (21 dic)

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| `etiquetaCuenta(cuenta)` | "Mesa 3" o "Para llevar · Juan" | Encabezado del ticket |
| `aTicket(cuenta, ronda)` | Arma el contrato `TicketCocina` solo con partidas activas | No expone datos de cobro a cocina |
| ✳️ `listarTickets()` | Rondas pendientes, en preparación y listas, por antigüedad (cocina/dueño) | Tablero de cocina |
| ✳️ `cambiarEstadoRonda(rondaId, estado)` | Solo permite pendiente → en preparación → lista y regresar un paso; actualiza `iniciada_en` y `lista_en`; si ya cambió lanza `RONDA_NO_DISPONIBLE` | Futuro RPC `cambiar_estado_ronda` (ya implementado en Supabase) |

### `comanda.mock.js`

| Nombre | Propósito | Justificación |
| --- | --- | --- |
| `redondear(valor)` | Redondeo a centavos | Evita errores de punto flotante |
| `calcularSubtotal(cuenta)` | Suma partidas activas de todas las rondas | El total siempre lo calcula el "servidor" |
| `cuentaPublica(cuenta)` | Copia solo los campos del contrato `Cuenta` | No expone datos internos |
| `buscarCuentaAbierta(estado, id)` | Encuentra la cuenta o lanza CUENTA_NO_ENCONTRADA / CUENTA_CERRADA | Validación común |
| `rondasListas(cuenta)` | Cuenta las rondas en estado `lista` (21 dic) | Marca "Ronda lista" en mesas y para llevar |
| `crearCuenta(sesion, datos)` | Cuenta nueva con mesero, fechas y totales en cero | Forma única de cuenta |
| ✳️ `listarMesas()` | Estado de cada mesa con cuenta, mesero, total y avisos | Mapa de mesas |
| ✳️ `listarParaLlevar()` | Pedidos para llevar abiertos | Lista lateral |
| ✳️ `obtenerCuenta(id)` | Detalle de una cuenta | Panel de cuenta |
| ✳️ `abrirCuenta(mesaId, personas)` | Abre la mesa si está libre (personas 1–20) | Futuro RPC `abrir_cuenta` |
| ✳️ `abrirParaLlevar(nombre)` | Cuenta para llevar con nombre (1–40 caracteres) | Futuro RPC `abrir_para_llevar` |
| ✳️ `agregarRonda(cuentaId, partidas)` | Valida cada partida con `validarSeleccion`, copia nombre y precio, crea la ronda "pendiente" y recalcula el total | Futuro RPC `agregar_ronda` (Zero Trust) |
| ✳️ `cerrarCuenta(cuentaId, { metodo, propina })` | Valida método y propina, cierra, deja la mesa "por limpiar" y atiende sus avisos | Futuro RPC `cerrar_cuenta` |
| ✳️ `cancelarCuentaVacia(cuentaId)` | Cancela solo si no hay rondas y libera la mesa | Error de apertura sin afectar ventas |
| ✳️ `liberarMesa(mesaId)` | Pasa de "por limpiar" a "libre" | Flujo de limpieza |
| ✳️ `entregarRonda(rondaId)` | Pasa una ronda de `lista` a `entregada` (mesero/dueño) (21 dic) | Futuro RPC `entregar_ronda` (ya implementado) |

---

## 6. Lanzador (`index.js`)

Script de arranque sin funciones con nombre: lista las mesas de prueba con enlace al Menú QR (`listarMesasDemo`) y conecta el botón "Reiniciar datos de prueba" (`reiniciarAlmacen`). `index.html` enlaza Comanda y Cocina.

---

## 7. Menú QR (`menu/js/`)

### `main.js`

| Nombre | Propósito |
| --- | --- |
| `leerToken()` | Lee `?mesa=` de la URL |
| `iniciar()` | Resuelve la mesa, carga menú y negocio en paralelo, pinta todo y monta acciones; en error muestra estado con "Reintentar" |

### `vistas.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `fotoProducto(producto, { clase, conTexto })` | Foto del platillo con carga diferida, o espacio reservado accesible si aún no hay foto |
| `precioProducto(producto)` | Precio con unidad o "Agotado hoy" |
| `tarjetaProducto(producto, alAbrir)` | Tarjeta del platillo (destacada si tiene etiqueta) |
| `seccionCategoria(categoria, alAbrir)` | Sección con título y tarjetas |
| `valorNegocio(valor, href)` | Valor o "Por confirmar"; enlace si aplica |
| `filaNegocio(icono, etiqueta, valor, href)` | Renglón de información del negocio |
| `soloDigitos(texto)` | Limpia teléfonos para `tel:` y WhatsApp |
| `seccionNegocio(negocio)` | Bloque de información del negocio; enlaces de reseñas y redes solo si son `https` |
| ✳️ `renderEsqueleto(nodos)` | Estado de carga |
| ✳️ `renderEncabezado(nodo, mesa)` | Encabezado con logo y número de mesa |
| ✳️ `renderNavegacion(nav, menu)` | Chips de categorías que desplazan a cada sección |
| `marcarActiva(nav, idSeccion)` | Marca el chip activo y lo centra |
| ✳️ `seguirCategorias(nav, contenido)` | `IntersectionObserver` que elige la primera sección visible en orden del DOM |
| ✳️ `renderMenu(contenido, menu, negocio, alAbrir)` | Pinta todo el menú y el negocio |
| ✳️ `renderError(nodos, error, alReintentar)` | Estado de error con reintento |

### `detalle.js`

| Nombre | Propósito |
| --- | --- |
| `filaOpcion(producto, grupo, opcion)` | Renglón de una opción con precio o "Agotado" |
| `bloqueGrupo(producto, grupo)` | Grupo de opciones con título |
| ✳️ `prepararHoja(dialogo)` | Cierre de la hoja con botón o tocando fuera |
| ✳️ `abrirDetalle(dialogo, producto)` | Abre la hoja con foto, descripción y opciones |

### `acciones.js`

| Nombre | Propósito |
| --- | --- |
| `claveEspera(token, tipo)` · `leerFinEspera` · `guardarFinEspera` | Guardan en `sessionStorage` cuándo termina la espera de cada aviso |
| `pintarBoton(boton, accion, contenido)` | Pinta el contenido del botón |
| `detenerEspera(boton)` | Detiene el contador (intervalos en `WeakMap`, sin duplicados) |
| `pintarNormal` · `pintarEnviando` · `iniciarEspera` | Estados del botón: normal, enviando, "Avisado" con cuenta regresiva |
| `crearBotonAccion(accion, contexto)` | Botón con confirmación, envío y manejo de LIMITE |
| ✳️ `montarAcciones(contenedor, contexto)` | Barra inferior "Llamar al mesero" y "Pedir la cuenta" |

---

## 8. Comanda (`comanda/js/`)

### `main.js` (orquestador)

| Nombre | Propósito |
| --- | --- |
| `mesaSeleccionada()` | Mesa actual según la selección |
| `renderTodo()` | Pinta panel de mesas y panel de cuenta |
| `manejarError(error)` | NO_AUTORIZADO → login; otros → toast |
| `refrescar()` | Carga mesas, para llevar, avisos y la cuenta abierta; descarta respuestas viejas con un contador de turno |
| `avisarRondasListas(mesas, llevar)` | Muestra "Mesa N: ronda lista para servir" cuando aumenta el conteo de rondas listas (21 dic) |
| `seleccionar(seleccion)` · `volver()` | Cambian entre mapa de mesas y cuenta (en celular, una pantalla a la vez) |
| `conBoton(boton, tarea)` | Atajo de `ejecutarConBoton` con `manejarError` (21 dic) |
| `campoTexto(opciones)` · `campoPersonas(inicial)` | Campos para los diálogos (nombre para llevar, contador 1–20) |
| `acciones` (objeto) | `elegirMesa`, `elegirLlevar`, `volver`, `nuevoLlevar`, `atenderAviso`, `abrirMesa`, `liberarMesa`, `elegirProducto`, `quitarPartida`, `enviarRonda`, `entregarRonda` (21 dic), `cerrarCuenta`, `cancelarCuenta` |
| `mostrarLogin()` · `entrar(sesion)` · `salir(mensaje)` | Ciclo de sesión: carga el menú, escucha cambios y refresca cada cierto tiempo; al salir detiene todo |

### `sesion.js`

Eliminado el 21 dic: su contenido pasó a `shared/js/ui/login.js`.

### `mesas.js`

| Nombre | Propósito |
| --- | --- |
| `hace(fechaIso)` | "hace 3 min" |
| `tarjetaAviso(aviso, alAtender)` | Aviso del QR con botón "Atender" |
| `marcaListas(cantidad)` | Pastilla "Ronda lista" / "N rondas listas" (21 dic) |
| `tarjetaMesa(mesa, seleccionada, alElegir)` | Tarjeta con estado, personas, tiempo, total, mesero y rondas listas |
| `tarjetaLlevar(cuenta, seleccionada, alElegir)` | Tarjeta de pedido para llevar |
| ✳️ `renderPanelMesas(nodo, datos, acciones)` | Avisos, rejilla de 5 mesas y lista para llevar |
| ✳️ `renderPanelMesasCargando(nodo)` | Esqueleto de carga |

### `cuenta.js`

| Nombre | Propósito |
| --- | --- |
| `lineaPartida(partida, accionQuitar)` | Renglón de platillo con opciones, nota, importe y botón quitar opcional |
| `bloqueEstado({ titulo, texto, boton })` | Estados vacíos (mesa libre, por limpiar, sin selección) |
| ✳️ `crearPanelCuenta(nodo, acciones)` | Panel de cuenta con pestañas Capturar/Cuenta y barra de ronda; reutiliza el catálogo por cuenta para conservar el scroll. En Capturar usa `cuenta__contenido--captura` (17 dic). Ronda lista resaltada con botón "Marcar como entregada" (21 dic) |

### `captura.js`

| Nombre | Propósito |
| --- | --- |
| `filaProducto(producto, alElegir)` | **(17 dic)** Renglón del platillo: nombre, resumen de opciones, precio con unidad o "Agotado" (deshabilitado) |
| ✳️ `renderCatalogo(nodo, menu, alElegir)` | **(reescrita 17 dic)** Menú completo en lista continua con título por categoría; chips fijos que desplazan a cada sección; chip activo según el scroll (una vez por cuadro con `requestAnimationFrame`); 2 columnas desde 1100 px |
| `bloqueGrupo(grupo)` | Grupo de opciones con radio o casillas; preselecciona si solo hay una disponible |
| ✳️ `abrirSelectorProducto(hoja, producto)` | Hoja para elegir opciones, cantidad y nota; muestra faltantes y precio; devuelve la partida validada o `null` |

### `cierre.js`

| Nombre | Propósito |
| --- | --- |
| `redondear(valor)` | Redondeo a centavos |
| `leerMonto(entrada)` | Lee un monto (acepta coma); `null` si vacío, `NaN` si inválido |
| `botonSegmento(texto, valor, alElegir)` · `marcar(grupo, valor)` | Botones segmentados (método y propina) |
| `fila(etiqueta, valor, clase)` | Renglón del resumen |
| ✳️ `abrirCierre(hoja, cuenta)` | Cierre: método, propina 0/10/15 % u "Otra", recibido y cambio (solo efectivo); bloquea si el recibido no alcanza |

### `ronda-local.js`

| Nombre | Propósito |
| --- | --- |
| `clave(cuentaId)` · `guardarRonda` | Persistencia de la ronda en curso por cuenta en `sessionStorage` |
| ✳️ `leerRonda(cuentaId)` | Partidas aún no enviadas |
| ✳️ `agregarARonda(cuentaId, partida)` · `quitarDeRonda(cuentaId, localId)` · `vaciarRonda(cuentaId)` | Edición de la ronda local |
| ✳️ `resumenRonda(ronda)` | Piezas y total estimado |
| ✳️ `aPartidasNuevas(ronda)` | Solo `producto_id`, `opcion_ids`, `cantidad`, `nota` (sin precios) para enviar |

---

## 9. Cocina (`cocina/js/`) (21 dic)

### `main.js` (orquestador)

| Nombre | Propósito |
| --- | --- |
| `nuevosVigentes()` | Rondas marcadas como nuevas durante 10 s |
| `renderTodo()` · `elegirColumna(columna)` | Pinta selector y tablero; cambia la columna visible en pantallas angostas |
| `pintarSonido()` | Ícono y etiqueta accesible del botón de sonido |
| `registrarNuevos(tickets)` | Detecta rondas pendientes que no estaban antes; las resalta y suena si no está silenciado (no suena en la primera carga) |
| `manejarError(error)` | NO_AUTORIZADO → login; RONDA_NO_DISPONIBLE → aviso y refresco; otros → aviso |
| `refrescar()` | Carga tickets descartando respuestas viejas |
| `cambiarYAvisar(ticket, estado, boton)` | Cambia el estado con el botón bloqueado y refresca |
| `avanzar(ticket, boton)` | Empezar / Listo con aviso "Deshacer" de `COCINA_DESHACER_SEG` |
| `mostrarLogin()` · `entrar(sesion)` · `salir(mensaje)` | Ciclo de sesión, escucha de cambios, refresco de respaldo y reloj de tiempos (15 s) |

### `tickets.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `COLUMNAS` · `AVANCE` · `TEXTO_ESTADO` | Configuración de columnas, botón por estado y textos |
| ✳️ `nivelEspera(desdeIso, ahora)` | `normal`, `ambar` o `rojo` según `COCINA_AMBAR_MIN` y `COCINA_ROJO_MIN` |
| `textoTiempo(ticket)` | "12 min" o "Lista hace 3 min" |
| `lineaPartida(partida)` · `tarjetaTicket(ticket, nuevo, alAvanzar)` | Renglón del platillo con nota resaltada; ticket completo con botón |
| ✳️ `renderSelector(nav, tickets, activa, alElegir)` | Selector de columna con conteos |
| ✳️ `renderTablero(nodo, tickets, nuevos, alAvanzar)` | Tres columnas conservando el scroll de cada una |
| ✳️ `actualizarTiempos(nodo, tickets)` | Actualiza textos y colores sin redibujar |
| ✳️ `renderTableroCargando(nodo)` | Esqueleto de carga |

### `sonido.js`

| Nombre | Propósito |
| --- | --- |
| ✳️ `leerSilencio()` · `guardarSilencio(silencio)` | Recuerda el silencio en `localStorage` |
| ✳️ `desbloquearAudio()` | Crea o reanuda el `AudioContext` tras el primer toque (regla de los navegadores) |
| ✳️ `sonarAviso()` | Tono de dos notas generado con Web Audio, sin archivos |

---

## 10. Backend (Supabase) — implementado (21 dic)

Archivos en `supabase/migrations/`. Todas las funciones son `security definer` con `search_path = ''`. Los errores se lanzan con el código de `errores.js` como mensaje.

### Funciones internas (no ejecutables desde el navegador)

| Función | Propósito |
| --- | --- |
| `exigir_rol(roles)` | Devuelve el perfil activo o lanza `NO_AUTORIZADO` |
| `mesa_por_token(token)` | Valida formato UUID y busca la mesa activa |
| `cuenta_json(id)` · `ticket_json(id)` | Arman los contratos `Cuenta` y `TicketCocina` |
| `recalcular_cuenta(id)` | Recalcula subtotal y total desde partidas activas |

### Funciones RPC expuestas

| Función | Rol | Propósito |
| --- | --- | --- |
| `rol_actual()` | Personal | Rol del usuario (usado también por RLS) |
| `obtener_menu()` | Todos | Menú con la forma del contrato |
| `obtener_negocio()` | Todos | Datos del negocio |
| `resolver_mesa(p_token)` | Todos | `{ numero }` o `null` |
| `crear_aviso(p_token, p_tipo)` | Todos | Aviso con límite de 60 s por tipo y mesa (detalle = segundos restantes); `pedir_cuenta` pasa la mesa a por cobrar |
| `obtener_perfil()` | Personal | `{ id, nombre, correo, rol }` |
| `listar_avisos_pendientes()` · `atender_aviso(p_aviso_id)` | Mesero, dueño | Avisos del QR |
| `listar_mesas()` · `listar_para_llevar()` · `obtener_cuenta(p_cuenta_id)` | Mesero, dueño | Lecturas de la Comanda |
| `abrir_cuenta(p_mesa_id, p_personas)` | Mesero, dueño | 1–20 personas; mesa libre y sin otra cuenta abierta |
| `abrir_para_llevar(p_cliente_nombre)` | Mesero, dueño | Nombre normalizado de 1–40 caracteres |
| `agregar_ronda(p_cuenta_id, p_partidas)` | Mesero, dueño | Valida todo (1–50 partidas, cantidad entera 1–20, agotados, opciones del platillo, únicas, obligatorias, nota ≤ 120) y calcula el precio en el servidor; si algo falla no guarda nada |
| `listar_tickets()` · `cambiar_estado_ronda(p_ronda_id, p_estado)` | Cocina, dueño | Tablero de cocina y transiciones válidas |
| `entregar_ronda(p_ronda_id)` | Mesero, dueño | `lista` → `entregada` |
| `cerrar_cuenta(p_cuenta_id, p_metodo, p_propina)` | Mesero, dueño | Propina 0–subtotal; registra pago, mesa por limpiar, atiende avisos |
| `cancelar_cuenta_vacia(p_cuenta_id)` | Mesero, dueño | Solo sin rondas |
| `liberar_mesa(p_mesa_id)` | Mesero, dueño | Solo desde por limpiar |

### Pendientes (Panel, 28 dic)

| Función | Rol | Propósito |
| --- | --- | --- |
| `kpis_dia(fecha)` | Dueño | Indicadores del día |
| `ventas_por_hora(fecha)` | Dueño | Ventas por hora |
| `top_productos(desde, hasta)` | Dueño | Platillos más vendidos |
| `buscar_ventas(filtros)` | Dueño | Historial de tickets |

---

## 11. Herramientas (`scripts/generar-seed.mjs`) (21 dic)

| Nombre | Propósito |
| --- | --- |
| `leerJSON(ruta)` | Lee un JSON del proyecto |
| `texto` · `numero` · `booleano` · `lista` · `filas` · `upsert` | Escapan valores y arman sentencias SQL `insert … on conflict do update` |
| `sqlCatalogo(menu, negocio, mesas)` | Genera `catalogo.sql`: negocio, categorías, productos, grupos, opciones y mesas; desactiva o borra lo que ya no está en los JSON |
| `sqlPerfiles(usuarios)` | Genera `perfiles.sql`: asigna rol por correo y muestra la verificación |
| (arranque) | Usa `normalizarMenu` del frontend para que el menú de Supabase sea idéntico al de prueba |