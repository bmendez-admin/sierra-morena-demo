# Sierra Morena — Sistema de Gestión (Demo)

Sistema web para **Sierra Morena Restaurant**, una fonda que hoy toma pedidos en tickets de papel. Conecta lo que piden las mesas, lo que se cocina, lo que se cobra y lo que ve el dueño.

> **Estado actual (21 dic 2026):** Menú QR, Comanda y Cocina terminados. Supabase creado y probado (esquema, seguridad, funciones, seed, usuarios). El **Menú QR ya lee el catálogo de Supabase**; Comanda, Cocina, login y avisos siguen con datos simulados hasta el 23 de diciembre.

---

## 1. Contexto del proyecto

| Concepto | Detalle |
| --- | --- |
| Cliente | Sierra Morena Restaurant (cliente externo, fuera de ADMIRA) |
| Desarrollador | Bryan Mendez |
| Propuesta | Aprobada por el cliente sin cambios |
| Etapa actual | Demo funcional con datos semi-reales (menú real, precios ficticios) |
| Entrega de la demo | **Lunes 4 de enero de 2027** |
| Repositorio | `sierra-morena-demo` (público, GitHub Pages) |
| Supabase | Proyecto `sierra-morena-demo`, West US (Oregon), plan Free |
| Etapas siguientes | Fase 1 (sistema completo, frontend migrado a Vue) → Fase 2 (mejoras) |

### Ruta del proyecto

1. **Propuesta**: documento, presentación y diseños de pantallas. ✅ Aprobada.
2. **Demo**: HTML, CSS y JS sin framework + Supabase. ⏳ En curso.
3. **Fase 1**: sistema completo. El frontend se migra a Vue; Supabase se conserva.
4. **Fase 2**: mejoras (inventario con recetas, modo sin internet, foto de ticket de compra, propinas en bolsa común, impresora térmica).

---

## 2. Avance de la demo

| Módulo | Ruta | Estado | Fuente de datos | Pruebas |
| --- | --- | --- | --- | --- |
| Lanzador | `/` | ✅ Listo | — | Manual |
| Menú QR | `/menu/?mesa=<token>` | ✅ Listo | **Supabase** (catálogo) · mock (avisos) | 23/23 + 14/14 con Postgres |
| Comanda | `/comanda/` | ✅ Listo con mocks | mock | 42/42 |
| Cocina | `/cocina/` | ✅ Listo con mocks | mock | 39/39 |
| Base de datos | `supabase/` | ✅ Creada en Supabase | — | 73/73 |
| Conexión Comanda, Cocina, login y avisos | — | ⏳ 23 dic | — | — |
| Panel | `/panel/` | ⏳ 28 y 29 dic | — | — |

### Qué hace cada módulo terminado

**Menú QR** (celular del comensal)
- Menú por categorías con chips fijos que siguen el desplazamiento; datos leídos de Supabase.
- Tarjetas con foto (o espacio reservado), resumen de opciones, rango de precio y "Agotado hoy".
- Detalle del platillo en hoja inferior con tamaños, carnes, indicaciones y precio extra.
- "Llamar al mesero" y "Pedir la cuenta" con confirmación y espera de 60 s por tipo.
- Información del negocio ("Por confirmar" donde falta el dato real).
- QR inválido: modo consulta. Sin conexión: error con "Reintentar".

**Comanda** (celular o tablet del mesero)
- Login con correo y contraseña; solo mesero y dueño.
- Mapa de 5 mesas: libre, ocupada, por cobrar (con aviso), por limpiar.
- Avisos del Menú QR con botón "Atender".
- Abrir mesa con número de personas; cancelar una mesa sin pedidos.
- Captura: menú completo en lista continua por categorías, chips para saltar de sección, selector de opciones con validación, nota y cantidad.
- Ronda local (no se envía hasta "Enviar a cocina"), con quitar partidas.
- Pestaña Cuenta con rondas enviadas, su estado y total.
- **Ronda lista:** la tarjeta de la mesa muestra "Ronda lista", aparece un aviso y el bloque de la ronda trae "Marcar como entregada".
- Cierre: efectivo o tarjeta, propina 0/10/15 % u "Otra", recibido y cambio.
- Mesa "Por limpiar" y el mesero la libera. Pedidos para llevar.
- Tablet: dos paneles (mesas | cuenta). Celular: una pantalla a la vez.

**Cocina** (tablet)
- Login: solo cocina y dueño.
- Tres columnas: Pendientes · En preparación · Listas para servir (en tablet vertical o celular, selector de columna).
- Ticket por ronda: mesa o cliente, ronda, mesero, personas, hora, platillos con opciones y nota resaltada.
- Tiempo de espera con color: verde < 10 min, ámbar 10–20, rojo > 20 (configurable).
- "Empezar" y "Listo" con **Deshacer** durante 5 s.
- Ronda nueva: resaltada y con tono de dos notas (botón para silenciar; se recuerda).
- La ronda sale de la pantalla cuando el mesero la marca entregada.

### Estados de una ronda

`pendiente` → `en_preparacion` → `lista` → `entregada`

- Cocina avanza de pendiente a lista y puede deshacer un paso.
- Solo el mesero marca `entregada`.

---

## 3. Stack tecnológico

| Capa | Tecnología | Motivo |
| --- | --- | --- |
| Frontend | HTML5, CSS3, JavaScript (ES modules), sin framework ni build | Misma estructura que el proyecto Hyatt; publicación directa en GitHub Pages |
| Backend | Supabase (PostgreSQL, Auth, Realtime, funciones RPC) | Base real, seguridad por filas (RLS) y tiempo real sin servidor propio |
| Hosting | GitHub Pages | Gratuito y estático |
| Dependencia externa única | `@supabase/supabase-js` **2.120.1** fijo por CDN (jsDelivr `+esm`) | Auth, RPC y Realtime juntos. Se carga solo en páginas que usan Supabase |
| Herramienta local | Node.js ≥ 18 (solo para `npm run seed`) | Genera el SQL del catálogo desde los JSON. Sin dependencias |
| Tipografía | Oswald (títulos) + Inter (texto) | Oswald replica el estilo condensado del logo |

### Línea gráfica

| Token | Valor |
| --- | --- |
| Fondo crema | `#F6F3EE` |
| Marca carbón | `#1C1917` |
| Acento rojo chile | `#A8321F` |

Todos los colores, espacios, radios y tipografías viven en `shared/css/tokens.css`.

---

## 4. Arquitectura

```
Menú QR · Comanda · Cocina · Panel        ← páginas independientes
              │
        shared/js (capa compartida)
   api/ · ui/ · realtime.js · datos/ · utils/
              │
   api/fuente.js elige la fuente POR MÓDULO
   (catalogo · avisos · auth · comanda · cocina)
         │                         │
   mocks/ (localStorage)    supabase/ + supabase.js
                                   │
                    Supabase (Auth · Postgres + RLS · RPC · Realtime)
```

- Las vistas **nunca** llaman a Supabase ni a los mocks directo: piden datos a `shared/js/api/`.
- Cada archivo de `api/` elige su fuente según `CONFIG.FUENTE_DATOS[modulo]`. Ambas fuentes devuelven la misma forma de datos (contratos en `types.js`).
- **Todas las lecturas y escrituras de Supabase pasan por funciones RPC** que validan rol y datos. El navegador no tiene permiso de escribir en ninguna tabla.
- El mock guarda el estado en `localStorage` y avisa a las otras pestañas con el evento `storage`. **Solo se comparte entre pestañas del mismo perfil del navegador.** Con Supabase esta limitación desaparece.
- `realtime.js` expone `escucharCambios`: hoy escucha el almacén simulado mientras algún módulo use mocks; el 23 dic escuchará Supabase Realtime.
- Al migrar a Vue, `api/`, `supabase/`, `datos/` y `errores.js` se reutilizan casi intactos.

---

## 5. Estructura de carpetas

```
sierra-morena-demo/
├── index.html · index.css · index.js     Lanzador: mesas de prueba, Comanda, Cocina, reiniciar datos
├── package.json                          Solo para "npm run seed" (type: module, sin dependencias)
├── data/
│   ├── menu.json                         Fuente única del menú (10 categorías, 17 platillos)
│   ├── negocio.json                      Datos del negocio (null = "Por confirmar")
│   └── demo/ mesas.json · usuarios.json  5 mesas con token_qr · usuarios de prueba
├── menu/                                 Menú QR
│   └── index.html · css/menu.css · js/ main · vistas · detalle · acciones
├── comanda/                              Comanda de meseros
│   └── index.html · css/comanda.css · js/ main · mesas · cuenta · captura · cierre · ronda-local
├── cocina/                               Pantalla de cocina
│   └── index.html · css/cocina.css · js/ main · tickets · sonido
├── shared/
│   ├── css/ tokens.css · base.css · components.css   (components incluye login y barra superior)
│   ├── img/logo-blanco.png
│   └── js/
│       ├── config.js · config.example.js
│       ├── errores.js · types.js · realtime.js · supabase.js
│       ├── api/ fuente · auth · avisos · catalogo · comanda · cocina
│       ├── supabase/ catalogo.supabase.js
│       ├── mocks/ almacen · auth · avisos · catalogo · comanda · cocina (.mock.js)
│       ├── datos/ normalizar-menu.js · partidas.js
│       ├── ui/ login.js · boton.js
│       └── utils/ dom.js · format.js · toast.js · dialogos.js
├── supabase/
│   ├── migrations/ 001_esquema · 002_seguridad · 003_funciones · 004_tiempo_real (.sql)
│   └── seed/ catalogo.sql · perfiles.sql   (generados, no editar a mano)
├── scripts/generar-seed.mjs
└── docs/ README.md · DICCIONARIO_FUNCIONES.md
```

Planeado: `panel/`, adaptadores `supabase/auth · avisos · comanda · cocina`, `supabase/seed/ventas_demo.sql`.

---

## 6. Base de datos (Supabase)

### Tablas (12)

`perfiles`, `negocio`, `categorias`, `productos`, `grupos_opciones`, `opciones`, `mesas`, `cuentas`, `rondas`, `partidas`, `pagos`, `avisos`.

- **IDs:** el catálogo usa claves de texto iguales a las de `menu.json` (`pozole`, `pozole.carne.surtido`); las mesas `mesa-N`; cuentas, rondas, partidas, pagos y avisos usan UUID.
- **Partidas** copian nombre, precio unitario y nombres de opciones: los tickets pasados conservan lo que se cobró.
- **Pagos** separados de cuentas: permite cuenta dividida en Fase 1.
- **Una sola cuenta abierta por mesa** (índice único parcial).
- **Estados como tipos enumerados.**

### Seguridad

- RLS activo en las 12 tablas. Permisos directos revocados a `anon` y `authenticated`.
- **Lectura sin sesión:** solo `negocio`, `categorias`, `productos`, `grupos_opciones`, `opciones`. Los tokens QR de `mesas` no son legibles sin sesión.
- **Lectura con sesión:** según rol (cocina no lee pagos ni avisos; un mesero solo ve su perfil; el dueño ve todos).
- **Escritura:** nadie escribe directo. Solo funciones RPC `security definer` con `search_path` vacío que validan rol y datos.
- Funciones internas (`exigir_rol`, `cuenta_json`, `ticket_json`, `recalcular_cuenta`, `mesa_por_token`) no son ejecutables desde el navegador.
- Errores del servidor con los mismos códigos de `errores.js` (`NO_AUTORIZADO`, `LIMITE`, `PRODUCTO_AGOTADO`…).
- Registro de usuarios nuevos **desactivado**; la **secret key fue eliminada** (no se usa en la demo).

### Funciones RPC

| Para | Funciones |
| --- | --- |
| Comensal (sin sesión) | `obtener_menu`, `obtener_negocio`, `resolver_mesa`, `crear_aviso` |
| Personal | `obtener_perfil`, `rol_actual` |
| Mesero / dueño | `listar_mesas`, `listar_para_llevar`, `obtener_cuenta`, `abrir_cuenta`, `abrir_para_llevar`, `agregar_ronda`, `entregar_ronda`, `cerrar_cuenta`, `cancelar_cuenta_vacia`, `liberar_mesa`, `listar_avisos_pendientes`, `atender_aviso` |
| Cocina / dueño | `listar_tickets`, `cambiar_estado_ronda` |

Pendientes para el Panel (28 dic): `kpis_dia`, `ventas_por_hora`, `top_productos`, `buscar_ventas`.

### Tiempo real

Publicación `supabase_realtime` con `mesas`, `cuentas`, `rondas`, `avisos`, `productos`, `opciones`.

### `menu.json` como fuente única

- Opciones como texto (`"Pierna"`) u objeto `{ nombre, precio_extra, disponible, clave }`.
- Catálogo de `indicaciones` definido una vez; cada producto lista sus claves.
- `normalizarMenu` valida y convierte; el generador de seed usa la misma función, por eso el menú de Supabase es idéntico al de prueba.
- **Cambiar a datos reales:** editar `data/*.json` → `npm run seed` → correr `supabase/seed/catalogo.sql` en el SQL Editor. Es repetible: actualiza, desactiva platillos quitados y no duplica.

---

## 7. Seguridad (frontend)

- **Zero Trust:** el navegador nunca envía precios ni totales; el servidor recalcula. Un `precio_unitario` enviado se ignora.
- **XSS:** todo el contenido dinámico se pinta con `crear()` y `textContent`.
- **Token QR** UUID aleatorio, validado con expresión regular antes de consultar.
- **Límite de avisos:** 1 por tipo cada 60 s por mesa (servidor).
- **Sesión por pestaña** (`sessionStorage`), también con Supabase Auth.
- **Errores controlados** con mensajes legibles; nunca detalle técnico.
- La **publishable key** es pública por diseño; la seguridad vive en RLS y en las funciones.

---

## 8. Requisitos

- Navegador moderno.
- Servidor local: Live Server de VS Code o `python3 -m http.server 5500`.
- Node.js ≥ 18 solo para regenerar el seed.

---

## 9. Configuración

`shared/js/config.js` (solo valores públicos). `config.example.js` es la plantilla y **no lleva datos reales**.

| Variable | Valor actual | Descripción |
| --- | --- | --- |
| `SUPABASE_URL` | `https://uubbcebqoafaqykoeevh.supabase.co` | URL del proyecto |
| `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | Llave pública (reemplaza a la anon, que Supabase retira a fines de 2026) |
| `FUENTE_DATOS` | `{ catalogo: 'supabase', avisos, auth, comanda, cocina: 'mock' }` | Fuente por módulo |
| `ZONA_HORARIA` | `'America/Mexico_City'` | Fechas y horas |
| `RUTA_DATOS` | con `import.meta.url` | Carpeta `data/` (local y GitHub Pages) |
| `MOCK_LATENCIA_MS` | `450` | Retraso simulado |
| `AVISO_ESPERA_SEG` | `60` | Espera entre avisos (mock; en Supabase está en la función) |
| `COCINA_AMBAR_MIN` · `COCINA_ROJO_MIN` | `10` · `20` | Colores de espera en Cocina |
| `COCINA_DESHACER_SEG` | `5` | Duración del botón Deshacer |
| `INTERVALO_REFRESCO_MS` | `30000` | Refresco de respaldo en Comanda y Cocina |

---

## 10. Cómo ejecutar

1. Abrir la carpeta en VS Code y lanzar **Live Server**.
2. `http://127.0.0.1:5500/` → lanzador.
3. **Menú QR:** enlaces de "Mesas de prueba".
4. **Comanda:** `/comanda/` · **Cocina:** `/cocina/`.

| Usuario | Rol |
| --- | --- |
| `mesero1@sierramorena.demo` (Luis) | Mesero |
| `mesero2@sierramorena.demo` (Ana) | Mesero |
| `dueno@sierramorena.demo` | Dueño |
| `cocina@sierramorena.demo` | Cocina |

Contraseña de todos: `demo1234` (mock y Supabase Auth).

**Importante mientras haya módulos en mock:** abrir Menú QR, Comanda y Cocina como **pestañas de la misma ventana**. "Reiniciar datos de prueba" borra mesas, cuentas y avisos simulados (no toca Supabase).

### Recrear Supabase desde cero

1. SQL Editor, en orden: `001_esquema`, `002_seguridad`, `003_funciones`, `004_tiempo_real`, `seed/catalogo.sql`.
2. Authentication → Users → Add user → Create new user: los 4 correos, contraseña `demo1234`, **Auto Confirm User**.
3. Correr `seed/perfiles.sql` (debe listar los 4 correos con rol).
4. Verificación: productos 17 · mesas 5 · usuarios 4 · perfiles 4 · tiempo real 6.
5. Authentication → Sign In / Providers: **Allow new users to sign up** apagado.

---

## 11. Calendario de la demo

| Fecha | Trabajo | Estado |
| --- | --- | --- |
| Mié 16 – Jue 17 dic | Estructura, sistema visual, contratos, mocks, Menú QR y Comanda | ✅ |
| Vie 18 dic | (sin sesión; se recuperó el 21) | — |
| Lun 21 dic | Cocina con mocks, Supabase completo, Menú QR conectado | ✅ |
| Mar 22 dic | Opcional (1–2 h): conectar login a Supabase Auth | ⏳ |
| Mié 23 dic | Conectar login (si no se hizo), avisos, Comanda y Cocina con tiempo real | ⏳ |
| Lun 28 dic | Panel Principal y Ventas (básico) + ventas ficticias de 4 semanas | ⏳ |
| Mar 29 dic | Panel Catálogo y pruebas completas | ⏳ |
| Mié 30 dic | GitHub Pages, QR de mesas, guion de demo | ⏳ |
| **Lun 4 ene 2027** | **Entrega** | — |

No laborables: fines de semana, 24, 25 y 31 de diciembre y 1 de enero. Sin día de margen: si hay retraso, Ventas se queda en lo básico.

---

## 12. Pendientes del cliente

Precios reales, fotos de platillos, horario, teléfono, dirección y confirmación de tamaños y carnes. No frenan la demo.

---

## 13. Deuda técnica conocida

| Deuda | Se resuelve en |
| --- | --- |
| Pista de credenciales en el login con contraseña `demo1234` en un repo público: cualquiera con el link puede entrar como mesero | Quitar la pista o cambiar contraseñas antes de compartir con el cliente |
| Credenciales de prueba en `usuarios.json` | Se deja de usar al conectar `auth` (23 dic) |
| Datos simulados solo entre pestañas del mismo perfil | 23 dic (Supabase) |
| supabase-js por CDN sin verificación de integridad (versión fija) | Fase 1 (Vue con build y dependencia instalada) |
| JS sin framework | Fase 1 (Vue) |
| QR como imágenes fijas | Fase 1 (gestión de mesas desde el Panel) |
| Sin cuenta dividida ni cancelaciones después de enviar a cocina | Fase 1 |
| Menú QR no se actualiza solo si cambia un agotado (requiere recargar) | 23 dic (tiempo real) |

---

## 14. Documentación relacionada

- Diccionario de funciones: `docs/DICCIONARIO_FUNCIONES.md`.
- Planeación técnica: documento "Planeación técnica — Demo Sierra Morena".
- Propuesta, presentación y diseños de pantallas: artefactos del 30 de noviembre.
- Metodología: `REQUISITOS_DE_PROMPT.md`.