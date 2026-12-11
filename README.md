# MontePica

Aplicación para una cevichería, construida con Expo, React Native, Expo Router y NativeWind. El login, el registro, el catálogo del cliente, los pedidos de servicio en salón y de domicilio, la bandeja del mesero y la gestión administrativa de productos/categorías, inventario, usuarios, mesas y visitas consultan el backend. El carrito permanece en memoria. El detalle del pedido a domicilio permite enviar un comprobante JPEG/PNG; la bandeja administrativa de revisión de transferencias ya está conectada y su prueba real queda pendiente. Otras pantallas administrativas conservan simulaciones locales.

## Avisos de cobertura en Android

En **Pedidos → Domicilio**, pulsa **Activar avisos de domicilio** y concede el permiso. Después de que la API guarde la solicitud, Android muestra **Solicitud registrada** una vez por ID. Cuando el personal aprueba o rechaza la cobertura, el backend envía el aviso remoto a los dispositivos registrados en sesiones vigentes. Al tocar el aviso, la app abre **Pedidos → Domicilio** y consulta el listado actualizado con la sesión del cliente.

La app Android usa `com.marlonx.montepica`, el proyecto EAS de `marlonx-as-team` y el archivo de configuración de Firebase `google-services.json`. La clave privada de la cuenta de servicio FCM V1 se carga en EAS y se guarda fuera del repositorio. La recepción remota requiere la compilación de desarrollo de MontePica.

1. En el backend, verifica que la conexión apunta a la base de **prueba**. Ejecuta `npm run migration:run` y arranca la API con `npm run start:dev`.
2. Abre la [compilación de desarrollo de esta revisión](https://expo.dev/accounts/marlonx-as-team/projects/MontePica/builds/5c07bbc5-1731-4352-a6b9-85eb82eaba3e). Cuando EAS publique la APK, instálala en el teléfono. Para una revisión posterior, genera otra con `npx eas-cli@latest build --platform android --profile development` si cambió la configuración nativa.
3. Conecta el teléfono a la misma red Wi-Fi que la computadora e inicia Metro con `npx expo start --dev-client`. En desarrollo, la app usa la API del puerto 3000 de la misma computadora que ejecuta Metro, así que no hay que configurar la IP. `EXPO_PUBLIC_API_URL` solo se usa en compilaciones sin Metro (preview o producción).
4. Usa cuentas de prueba para activar los avisos, solicitar cobertura y resolverla desde administración. Repite con Android en primer plano, en segundo plano y con la app cerrada. Comprueba que al tocar el aviso aparezca el estado actualizado.

Expo Export generó los bundles de Android, iOS y web. Se probaron de forma aislada el permiso bloqueado, la respuesta correcta o fallida de la API, la deduplicación, la rotación del token y el manejo de la pulsación. Queda pendiente la recepción real en Android.

## Estructura del código

```text
./
├── assets/                              # Imágenes e iconos de la aplicación
├── src/
│   ├── app/                             # Entradas y layouts de Expo Router
│   │   ├── _layout.jsx                  # Stack raíz y estilos globales
│   │   ├── index.jsx                    # Bienvenida pública y destino según el rol
│   │   ├── (auth)/                      # Rutas /login y /register
│   │   ├── (client)/                    # /home, /scan-table, /menu, /orders, /rewards, /product/[id]
│   │   ├── waiter/                      # /waiter (mesas), /waiter/table/[tableId], /waiter/orders (comandas)
│   │   └── admin/                       # /admin/dashboard, tables, finance, expenses, operations, products, movement, usuarios, cobros, puntos y deliveries
│   ├── components/                      # Guía breve y UI transversal
│   │   ├── components.md                # Referencia a esta guía
│   │   └── ui/Title.jsx                 # Título genérico
│   ├── features/
│   │   ├── auth/                        # Formularios, pantallas, API y validadores
│   │   ├── client/                      # Inicio, escáner, menú, detalle, pedidos, puntos/recompensas y UI cliente
│   │   │   ├── api/                     # Catálogo, QR, participación y pedidos
│   │   │   ├── hooks/                   # Escáner, participación y pedidos
│   │   │   └── data/                    # Mappers, carrito y caché SQLite nativa del catálogo
│   │   ├── waiter/                      # Tablero de mesas, detalle de mesa, comandas y cambios al pedido
│   │   └── admin/                       # Catálogo, inventario, usuarios, mesas/visitas API; panel demo
│   │       ├── api/                      # APIs administrativas de catálogo, inventario, usuarios, mesas y visitas
│   │       ├── components/               # Tarjetas, listas, modal de visita y QR administrativo
│   │       ├── hooks/                    # Coordinación de solicitudes de mesas, visitas y QR
│   │       └── data/                     # Mappers API y semillas de pantallas demo
│   └── shared/
│       ├── api/apiClient.js             # Cliente Axios; en desarrollo usa la API de la máquina de Metro
│       ├── session/sessionStore.js      # Sesión en memoria y SecureStore nativo
│       └── validators/emailValidator.js # Validación de correo reutilizada
├── global.css                           # Directivas globales de Tailwind
├── app.json                             # Configuración de Expo y sus plugins
├── babel.config.js                      # Babel y preset de NativeWind
├── jsconfig.json                        # Alias @/ hacia src/
├── metro.config.js                      # Metro integrado con NativeWind
├── package.json                         # Dependencias y comandos npm
└── tailwind.config.js                   # Archivos que analiza Tailwind
```

### Responsabilidad de las carpetas

- `app/` solo declara navegación. Cada archivo de ruta conecta Expo Router con una pantalla o layout de una feature. Los nombres entre paréntesis agrupan rutas sin agregarse a la URL.
- `features/auth/` contiene los formularios y las llamadas de registro e inicio de sesión al backend.
- `features/client/` contiene el recorrido del cliente. `api/catalogApi.js` consulta productos y categorías, `api/tableAccessApi.js` valida el QR, y `api/ordersApi.js` crea y consulta pedidos. `hooks/useTableQrScanner.js` coordina lectura, bloqueo, reintento y cancelación; `hooks/useClientOrders.js` coordina lista y envío idempotente. `data/menuProductMapper.js` adapta productos, `data/menuCatalogCache.native.js` conserva el último catálogo completo en SQLite en iOS/Android y `data/menuCatalogCache.web.js` desactiva esa caché en web. `data/orderMapper.js` adapta pedidos y `data/orderStore.js` conserva el carrito y el contexto de envío en memoria.
- `features/waiter/` sigue `docs/flujos-salon-y-mesero.md`. **Mesas** (`/waiter`) muestra el tablero de `GET /admin/floor` (libre, ocupada, requiere atención con sus motivos), con la insignia de mesas por atender en la pestaña; el layout lo consulta cada 5 s con `useLivePolling`. **Detalle de mesa** (`/waiter/table/[tableId]`, `GET /admin/floor/tables/:id`) reúne solicitudes de ingreso, pedidos nuevos, pedidos en curso con sus solicitudes de cancelación, transferencias por verificar, la cuenta por cliente con cobro en efectivo y el cierre de mesa. **Agregar a la mesa** y **Editar** abren `/waiter/table/[tableId]/order` con todo el catálogo activo (`GET /admin/products`, incluidos los productos ocultos del menú). **Comandas** (`/waiter/orders`) agrupa los pedidos por confirmar, en cocina y listos. La lógica pura vive en `data/` con pruebas `node --test`; las escrituras usan `Idempotency-Key` y un resultado incierto se reintenta con la misma clave.
- `features/admin/` gestiona productos/categorías, inventario diario, usuarios, mesas, visitas y solicitudes/configuración de domicilios desde el backend. El panel consulta jornada, caja, pedidos, inventario y mesas al backend; las métricas sin endpoint se retiraron.
- `shared/` contiene módulos transversales como Axios y la sesión. Axios agrega el token de acceso al llamar endpoints protegidos. En iOS/Android, SecureStore conserva la sesión entre reinicios; en web solo se mantiene en memoria.
- `components/ui/` contiene elementos visuales reutilizables que no conocen las reglas de una feature, como `Title.jsx`.
- `assets/` guarda las imágenes y los iconos locales.

## Recorrido de navegación

1. Expo Router toma `src/app/` como raíz; `src/app/_layout.jsx` monta el Stack principal.
2. Al abrir la app se comprueba la sesión. `/` dirige según el rol; sin sesión muestra una bienvenida pública con información de MontePica, especialidades ilustrativas y accesos a `/login` y `/register`. No consulta el catálogo ni muestra precios o stock.
3. Login o registro validan la cuenta con el backend; la sesión restaura el destino correspondiente al rol.
4. Desde `/home`, **Pedir a domicilio** abre `/menu`; **Para servirse** abre `/scan-table`. La cámara lee un QR y `POST /table-access/resolve` valida su token. Si el backend lo acepta, la app muestra el código real de mesa y permite continuar al menú.
5. El menú obtiene productos y categorías del backend. En iOS/Android guarda una copia completa del catálogo en SQLite tras una consulta satisfactoria; si una consulta posterior falla por conexión, ofrece esa copia e indica cuándo fue guardada. Web sigue consultando el backend. El detalle puede mostrar un producto guardado sin conexión, pero deshabilita **Agregar** porque su precio podría estar desactualizado. En servicio en salón, el `visitId` real viaja del escáner al menú, al detalle y al carrito, sin enviar el token QR en la navegación. `/orders` envía el carrito a `POST /visits/:id/orders` y consulta pedidos en `GET /me/orders`. En domicilio solicita cobertura, crea el pedido tras una aprobación y permite enviar un comprobante desde el detalle; el envío no implica que el pago esté confirmado.
6. `/admin/products` consulta el catálogo administrativo y permite crear/editar productos y categorías con permisos `catalog.read` y `catalog.write`. `/admin/inventory` consulta la jornada actual y las existencias; `/admin/movement` inicializa o modifica el inventario según los permisos de la cuenta. El panel consulta datos operativos disponibles al backend y no presenta ventas por hora ni ticket medio simulados.

La pestaña **Cuenta** muestra los datos de sesión y permite cambiar la contraseña o cerrar sesión. En **Pedidos**, los selectores **En salón** y **A domicilio** muestran carritos separados. Confirmar un pedido vacía solo el carrito del servicio correspondiente.

## Dependencias entre módulos

La dirección permitida es:

```text
app → features → shared
              → components/ui
```

Una feature puede usar sus propios componentes y datos, además de módulos compartidos. Las features no deben importar otras features. `shared/` y `components/ui/` no deben importar rutas ni código de features. Mantener esta dirección permite reutilizar catálogo y sesión sin que cliente, autenticación, mesero y administración dependan directamente entre sí.

Para decidir dónde poner código nuevo:

- Un formulario exclusivo de registro pertenece a `features/auth/components/`.
- Una tarjeta usada solo por el menú pertenece a `features/client/components/`.
- Las llamadas del catálogo y la resolución QR pertenecen a `features/client/api/`; la adaptación del catálogo vive en `features/client/data/` y la coordinación asíncrona del escáner en `features/client/hooks/`.
- Las llamadas protegidas de gestión de productos/categorías pertenecen a `features/admin/api/catalogAdminApi.js`; su adaptación pertenece a `features/admin/data/adminCatalogMapper.js`.
- La consulta de jornadas, existencias y movimientos pertenece a `features/admin/api/inventoryAdminApi.js`; `features/admin/data/inventoryMapper.js` adapta cada existencia para la pantalla.
- La apertura, consulta y cierre de visitas administrativas pertenece a `features/admin/api/visitsAdminApi.js`; su coordinación vive en `features/admin/hooks/useAdminVisits.js` y el modal propio en `features/admin/components/TableVisitModal.jsx`.
- El QR fijo de cada mesa se emite con `features/admin/hooks/useTableQr.js` y `components/tables/TableQrPanel.jsx` lo dibuja con `react-native-qrcode-svg`.
- Los datos semilla que solo usa administración pertenecen a `features/admin/data/`.
- El usuario actual usado por autenticación y otras pantallas pertenece a `shared/session/`.
- Un título visual que puede usarse en varias pantallas sin reglas de negocio pertenece a `components/ui/`.
- Una regla de validación reutilizada por más de una feature pertenece a `shared/validators/`.
- Una ruta nueva se declara en `app/`; el JSX de la pantalla se coloca en la feature correspondiente.

## Estado local y límites actuales

El login y el registro llaman al backend. La sesión se conserva en memoria y en SecureStore para iOS/Android; en web se pierde al recargar. `apiClient` adjunta automáticamente el token de acceso a los endpoints protegidos.

El catálogo del cliente y `/admin/products` usan los mismos productos del backend. `/admin/inventory` muestra existencias reales de la jornada actual; consultar operación e inventario requiere `operations.read` e `inventory.read`; abrir la jornada requiere `operations.open`; inicializar requiere `inventory.initialize`; registrar movimientos requiere `inventory.move`; y ajustar un conteo requiere `inventory.adjust`. Las operaciones de escritura usan claves idempotentes. El comprobante de movimiento solo se previsualiza en el dispositivo y no se envía. El catálogo no incluye imágenes ni stock: las cantidades vienen del servicio de inventario diario, no de `tracksInventory`. El carrito del cliente permanece en `orderStore.js`, pero los pedidos de servicio en salón y de domicilio se crean y consultan en el backend. La bandeja `/waiter` consulta pedidos de modalidad local, detalle e historial; los cambios requieren `orders.manage` y usan la versión esperada más una clave idempotente. Las solicitudes de cobertura y el envío de comprobantes de domicilio están conectados; la decisión administrativa del pago sigue pendiente. El panel administrativo consulta jornada, resumen de caja, pedidos, inventario y visitas abiertas de mesas.

### Catálogo disponible sin conexión

En iOS y Android, abrir el menú con conexión descarga todos los productos (recorriendo las páginas del backend) y sus categorías, y guarda el resultado como una sola entrada en `expo-sqlite`. Una consulta completa nueva reemplaza la copia anterior; una consulta parcial o fallida no la borra. Si no hay conexión al cargar el menú, la app muestra el catálogo guardado, su fecha y **Reintentar**. Los errores HTTP del backend, como permisos o recursos no disponibles, se muestran como errores y no se ocultan usando datos antiguos. En web no se crea almacenamiento local y se requiere conexión.

Al abrir un detalle sin conexión, la app busca el producto en esa copia. El nombre, descripción y precio se señalan como catálogo guardado y el botón para agregar al carrito queda deshabilitado: el precio local puede estar desactualizado y los pedidos necesitan validación actual del servidor. Una imagen remota que no cargue conserva el icono del producto. La caché no guarda sesión, pedidos, inventario ni carrito, no habilita pedidos sin conexión y no reemplaza la confirmación del backend.

`/admin/tables` muestra el estado en vivo de cada mesa, genera su QR fijo (`POST /admin/tables/:id/qr`, con confirmación porque invalida el impreso) y, desde **Ver visita**, permite abrir y cerrar la visita actual. Abrir requiere `visits.manage`, mesa activa y jornada abierta. Consultar fechas requiere `visits.read`; gestionar visitas no exige `tables.manage`. Cerrar requiere confirmación, finaliza participaciones y falla si hay consumos pendientes; la solicitud lleva una clave idempotente reutilizable ante reintentos. El token QR se conserva solo en memoria mientras la hoja de la mesa permanece abierta; la API lo entrega una sola vez.

`/scan-table` lee únicamente códigos QR y envía el contenido leído como `qrToken` a `POST /table-access/resolve` con la sesión actual. La respuesta muestra el `tableCode` y `visitId` reales y permite abrir `/menu` con el servicio en salón. Resolver el QR solo valida la mesa y su visita: no crea una participación ni confirma el ingreso. El token permanece en memoria durante la consulta y no se incluye en la navegación. El cliente solicita participación explícitamente y consulta su estado; para enviar pedidos locales el backend exige aprobación y una cuenta abierta.

## Pedidos locales del cliente

`/orders` consulta pedidos propios del local mediante `GET /me/orders`, con páginas de 20 y modalidad `local`. Para crear uno, `useClientOrders.js` coordina el carrito con `ordersApi.js` y envía `POST /visits/:id/orders`. El cuerpo contiene UUID de productos y cantidades. Variantes del mismo producto se agrupan porque el contrato no acepta UUID duplicados; picante y notas se envían como observaciones dentro del límite del backend. El servidor valida participación aprobada, cuenta abierta, jornada, caja e inventario, y calcula el total final.

La creación usa `Idempotency-Key`. Si la respuesta queda incierta, se bloquean cambios en el carrito y se permite reintentar el mismo cuerpo con la misma clave. Una respuesta confirmada limpia el carrito; si falla la recarga, la interfaz informa que el pedido se guardó y permite actualizar la lista sin volver a crearlo. La pantalla muestra estados, fechas, cantidades y totales del servidor; no inventa etapas de preparación.

El pedido de domicilio requiere enviar primero una solicitud de cobertura y dirección. `/orders` crea y consulta esa solicitud con el backend; `/admin/deliveries` configura la cobertura y permite revisar solicitudes. Tras la aprobación, el cliente confirma el pedido desde su carrito. En el detalle puede cargar un comprobante JPEG/PNG de hasta 5 MiB; la respuesta `pendingVerification` indica que el personal debe revisarlo. La bandeja del mesero consulta pedidos de salón del backend, de forma independiente al carrito del cliente.

## Configuración y comandos

- `package.json` declara Expo SDK 58, React Native, Expo Router y NativeWind. Sus scripts son `start`, `android`, `ios` y `web`; no hay comandos de lint ni pruebas unitarias configuradas.
- `app.json` configura nombre, iconos, plataformas y plugins de Expo, incluido `expo-sqlite` para la caché nativa del catálogo.
- `jsconfig.json` resuelve imports `@/` hacia `src/`.
- `babel.config.js` usa `babel-preset-expo` y el preset de NativeWind.
- `metro.config.js` integra NativeWind con Metro y carga `global.css`.
- `tailwind.config.js` indica a Tailwind qué archivos revisar para encontrar clases.
- `global.css` activa las capas base, componentes y utilidades de Tailwind.

Verificación de esta implementación: `npx expo export --platform all --output-dir dist/offline-catalog-check` generó bundles web, Android e iOS; `git diff --check` pasó. No se probó el modo avión ni la persistencia tras reiniciar en dispositivos físicos, así que esas comprobaciones siguen pendientes. No hay scripts de lint, pruebas unitarias ni tipos configurados.

## Solicitudes de cobertura sin conexión

En Android e iOS, **Pedidos → Domicilio** guarda en SQLite la última configuración de cobertura consultada. Tras esa primera consulta, el cliente puede enviar el formulario sin conexión y verlo como **Pendiente de envío**. Se guarda una solicitud por cuenta, incluida la ubicación cuando el cliente la adjunta. Una sesión de cliente restaurada permite consultar la cola si la API no responde. Web requiere conexión.

En primer plano, la app intenta enviar al guardar, al reconectar o al volver a abrirla. El cliente también puede pulsar **Reintentar envío**. Ante un resultado incierto se conservan el cuerpo y la clave de idempotencia. Si cambió la configuración, **Revisar datos y cobertura** recupera el formulario usando las condiciones vigentes antes de volver a confirmar. La app muestra **Solicitud registrada** y programa el aviso local después de que el backend confirma. Cambiar de cuenta pausa la cola de la cuenta anterior.

Para probarlo en un teléfono con una nueva compilación de desarrollo, consulta primero la cobertura, activa modo avión, guarda una solicitud y vuelve a abrir la app. Desactiva el modo avión y comprueba que haya una sola solicitud registrada en el backend. Ejecuta Metro con `npx expo start --dev-client`. Si el backend es local, la URL de la API debe ser accesible desde el teléfono. Para generar un cliente de desarrollo Android con NetInfo, usa `npx eas-cli@latest build --platform android --profile development`.

Verificación de la cola: se generaron los bundles de Android, iOS y web. En una comprobación aislada con SQLite y una API simulada se verificaron el reinicio, la reconexión, el reintento con la misma clave y cuerpo, el cambio de cuenta, el conflicto de configuración y un fallo de escritura. Queda pendiente probar el recorrido en teléfonos con el backend de prueba.

Desde esta carpeta, inicia el proyecto con:

```bash
npx expo start
npx expo start --android
npx expo start --ios
npx expo start --web
```

Las reglas de colaboración y mantenimiento del proyecto están en [AGENTS.md](AGENTS.md).

El panel administrativo incluye **Jornadas e historial** con filtros de abiertas y cerradas y páginas de 20. El backend expone `GET /admin/operations/days` con permiso `operations.read`; al seleccionar una jornada se consulta el detalle y la vista previa de cierre, incluso si no tiene caja. La prueba de este recorrido contra el backend está pendiente.

## Estimación de trayecto de domicilio con OSRM

En Android e iOS el recorrido se dibuja en una vista web con MapLibre y mapas de OpenFreeMap, sin clave de Google Maps. El mapa necesita internet y carga MapLibre desde jsDelivr y mosaicos de OpenFreeMap; estos servicios reciben solicitudes para la zona visualizada. Si el mapa falla, la distancia y el tiempo siguen disponibles. Es necesario generar una nueva compilación de desarrollo para incluir `react-native-webview`.

En **Pedidos → Domicilio**, adjunta una ubicación y pulsa **Calcular trayecto**. Una consulta HTTPS a OSRM devuelve la distancia por carretera, el tiempo estimado de conducción y los puntos de la ruta. La estimación es informativa. La tarifa y la decisión de cobertura provienen del backend incluso cuando falla la consulta externa.

1. Define `EXPO_PUBLIC_RESTAURANT_LATITUDE` y `EXPO_PUBLIC_RESTAURANT_LONGITUDE` en `.env` con las coordenadas decimales verificadas del local. Para la práctica puedes configurar un punto público como origen y usar otro como destino. Reinicia Metro para aplicar los cambios.
2. Abre la app en Expo Go en Android o iOS. Entra como cliente, ve a **Pedidos → Domicilio**, pulsa **Usar mi ubicación** y luego **Calcular trayecto**. El mapa debe mostrar ambos marcadores y la línea entre ellos. En web, abre desde `localhost` o HTTPS para la captura de ubicación y comprueba la distancia y el tiempo.
3. Para comprobar la recuperación, repite con la red desconectada y usa **Reintentar cálculo** tras reconectar. Quitar o actualizar la ubicación descarta el trayecto anterior. Si falta el punto del local, el formulario sigue disponible.

La petición se inicia al pulsar el botón y envía los dos pares de coordenadas sin credenciales. El servidor público las registra y la interfaz muestra el aviso antes de consultar. La estimación vive en memoria y no forma parte de la cola SQLite. [API de OSRM](https://project-osrm.org/docs/v26.6.1/http) · [Política del servidor de demostración](https://routing.openstreetmap.de/about.html)

## Usuarios y mesas conectados

`/admin/users` consulta usuarios y roles y permite crear y actualizar cuentas mediante `usersAdminApi.js`. Requiere `users.read` y `roles.read` para la consulta, `users.create` para crear y `users.update` para editar. La contraseña inicial solo se envía al crear; la API controla duplicados y restricciones de rol/estado.

`/admin/tables` consulta, crea y edita mesas reales con `tablesAdminApi.js`. Requiere `tables.read` para listar y consultar una mesa, y `tables.manage` para crear o editarla. Solo se envía `{code}` (entre 1 y 40 caracteres sin espacios exteriores); la API normaliza el código y comprueba duplicados. Permite editar el código y activar o desactivar una mesa mediante PATCH. No se puede desactivar una mesa con visita abierta; el backend vuelve a comprobar esta restricción. Capacidad, zona y QR no forman parte de la gestión actual.

`adminTableMapper.js` adapta código, estado activo y visita abierta. `tableFloorMapper.js` combina las mesas con `GET /admin/floor` y calcula Libre, Ocupada, Requiere atención o Inactiva; si ese endpoint responde 404, una visita abierta cuenta como ocupada. `useAdminTables.js` recorre todas las páginas de mesas, se actualiza cada 5 segundos con `useLivePolling` y coordina creación y edición; `components/tables/` presenta la cuadrícula con filtros por estado, la hoja de cada mesa y su QR.

La acción **Visita** consulta nuevamente la mesa y abre un modal con su estado. `visitsAdminApi.js` llama a la API; `useAdminVisits.js` coordina consulta, apertura, cierre, permisos e idempotencia; `TableVisitModal.jsx` presenta el detalle y la confirmación de cierre. `tables.read` permite consultar la mesa, `visits.read` permite ver estado y fechas de la visita, y `visits.manage` permite abrirla o cerrarla, sin requerir `tables.manage`. La apertura solo se permite en una mesa activa sin visita y el backend exige una jornada operativa abierta. El cierre finaliza participaciones y el backend lo rechaza si hay consumos pendientes. Los cierres envían una clave `Idempotency-Key`; los reintentos del mismo cierre reutilizan esa clave. Tras abrir o cerrar se actualiza el listado. La consulta y las decisiones de participantes están implementadas; el historial de visitas no forma parte de las pantallas actuales.

El panel mantiene sus semillas de mesas independientes. El escáner resuelve QR reales mediante el backend, pero la existencia de una visita no se interpreta como permiso de ingreso: resolver el QR no crea una participación. La aprobación y el rechazo están conectados en el modal administrativo; la salida voluntaria del cliente está conectada.


## Participación del cliente desde el escáner

Después de resolver el QR, el escáner consulta las participaciones propias por páginas de hasta 100 y busca la visita reconocida. Si existe una, muestra su estado real y permite actualizarla con `GET /me/participants/:id`. Si no existe, permite solicitar ingreso con un alias de 1 a 80 caracteres y `POST /visits/:id/participants`, enviando `{qrToken, alias}` e `Idempotency-Key`.

`participationApi.js` contiene las llamadas Axios; `useVisitParticipation.js` coordina consulta, envío, bloqueo y respuestas obsoletas; `VisitParticipationPanel.jsx` presenta formulario y estados dentro del escáner. El hook del escáner conserva el QR solo en memoria y lo limpia al confirmar una participación, reiniciar, continuar o abandonar. Ante resultado incierto se conserva la clave y el alias para un reintento explícito; abandonar no revierte un envío recibido por el servidor. No hay consultas periódicas.

Ver menú permite explorar el catálogo. Los pedidos de servicio en salón y de domicilio se crean y consultan con el backend. El cliente puede enviar un comprobante JPEG/PNG para el pedido a domicilio, aunque la revisión administrativa del pago sigue pendiente. La bandeja del mesero gestiona pedidos locales del backend por separado del flujo del cliente. La consulta, aprobación/rechazo y finalización administrativa, además de la salida voluntaria del cliente, están conectadas; falta verificarlas con backend y cuentas de prueba.

Comprobaciones de esta etapa: Expo Export completó bundles web, iOS y Android; `git diff --check` pasó. Las comprobaciones aisladas con API simulada verificaron paginación, alias vacío, bloqueo de envíos simultáneos, reintento con cuerpo/clave idénticos, actualización de estado y respuesta posterior al desmontaje. No se probaron cámaras físicas ni escrituras contra el backend. SonarCloud consultado: último análisis del 30 de octubre de 2026, correspondiente a otra revisión; no confirma esta entrega. Lint, suite de pruebas y tipos siguen sin configuración.


## Aprobación y rechazo de participantes

El modal de visita de `/admin/tables` consulta y decide solicitudes con `participants.manage`, además de `tables.read` para entrar a la pantalla. No requiere `visits.read`, `visits.manage` ni `tables.manage` para esas acciones. Usa `participantsAdminApi.js`, `useAdminParticipants.js` y `VisitParticipants.jsx`: API, coordinación y presentación respectivamente. Muestra páginas de 20, filtros por estado y actualización manual. Aprobar envía `{}`; rechazar exige un motivo de 1 a 500 caracteres sin espacios exteriores. Ambos envíos llevan `Idempotency-Key`.

Los resultados inciertos conservan clave y cuerpo para reintento explícito. La reconciliación recorre páginas sin filtro antes de mostrar el estado encontrado; no atribuye el resultado a una escritura no confirmada. Durante el envío se bloquean cierre del modal y escrituras de visita/QR. Una recarga fallida después de confirmar la decisión solo requiere reintentar la consulta. Emitir QR refresca participantes; cambiar/cerrar visita desmonta la sección y cancela consultas. El cliente actualiza su estado manualmente desde el escáner.

- [ ] Verificar aprobación/rechazo con backend y cuentas de prueba, incluidos errores, concurrencia, QR renovado y plataformas físicas; confirmar SonarCloud de esta revisión.
- [x] Conectar la finalización administrativa de participaciones aprobadas. La verificación real de permisos y consumos pendientes sigue pendiente.

Verificación administrativa de esta entrega: bundles web, iOS y Android exportados correctamente y `git diff --check` sin errores. Comprobaciones aisladas con API simulada: consulta filtrada, motivo vacío, bloqueo de envíos repetidos, reintento con la misma clave, recarga tras confirmación y respuesta posterior al desmontaje. No se realizaron escrituras reales ni pruebas con dispositivos. SonarCloud devuelve OK para el análisis del 30 de octubre de 2026, de otra revisión; la puerta actual queda pendiente. Lint, suite de pruebas y tipos no están configurados.


## Salida voluntaria del cliente

El panel del escáner permite cancelar solicitudes pendientes y salir de participaciones aprobadas mediante `POST /me/participants/:id/leave`, con `{}` e `Idempotency-Key`. `participationApi.js` realiza la solicitud, `useVisitParticipation.js` consulta el estado antes de confirmar y coordina el envío; `VisitParticipationPanel.jsx` presenta acciones, confirmaciones y resultado.

Si la solicitud cambia de estado durante la consulta previa, se exige otra confirmación. Una aprobación concurrente posterior puede convertir la cancelación en una salida; la confirmación lo explica. El backend rechaza salidas con consumos pendientes y conserva las participaciones canceladas o finalizadas, sin permitir otro ingreso en la misma visita.

La salida tiene su clave y contexto propios, separados del ingreso. Ante resultado incierto, consultar conserva la clave mientras el estado siga pendiente/aprobado; un estado terminal se muestra sin atribuirlo al envío no confirmado. Los reintentos son explícitos. Abandonar la pantalla no revierte una solicitud recibida por el servidor. No se agrega historial ni acceso global a participaciones.

- [ ] Verificar salida del cliente con backend y dispositivos de prueba y confirmar SonarCloud de esta revisión. Pruebas aisladas: consulta previa, cambio concurrente, cancelación, finalización, bloqueo de envíos, clave reutilizada, errores 400/401/403/404/409 y respuesta tardía.

## Configuración y revisión administrativa de domicilios

`/admin/deliveries` consulta la configuración versionada y lista solicitudes de todas las jornadas en páginas de 20. `deliveryAdminApi.js` realiza las solicitudes; `useAdminDeliverySettings.js` coordina carga, validación y guardado idempotente de la configuración; `DeliverySettingsPanel.jsx` presenta la configuración y el editor; `useAdminDeliveryRequests.js` mantiene la consulta y las decisiones de solicitudes. `adminDeliveryOperationStore.js` conserva temporalmente por usuario los envíos cuyo resultado quedó incierto y coordina un único bloqueo de escritura entre ambas responsabilidades.

Consultar configuración y solicitudes requiere `delivery.read`; cambiar la configuración requiere `delivery.configure`; aprobar o rechazar requiere `delivery.review`. El editor administra habilitación, descripción de cobertura, tarifa USD con precisión de centavos y plazo de envío de comprobante (60–86400 segundos). Cada guardado crea una nueva versión mediante `PUT /admin/delivery/settings` y una `Idempotency-Key`; si no hay cambios no se envía la solicitud. Antes de escribir se consulta la versión actual; si cambió desde que se abrió el formulario, se conservan los valores y se pide confirmación explícita. El backend sigue siendo la autoridad ante carreras concurrentes.

Un resultado incierto no se reenvía automáticamente: se puede consultar la configuración vigente y reintentar exactamente el mismo cuerpo con la misma clave. Una nueva configuración puede hacer que solicitudes pendientes con una versión anterior ya no cumplan las condiciones para ser aprobadas. Aprobar cobertura no crea un pedido automáticamente; el cliente confirma el pedido desde el carrito. Al crear una solicitud, el cliente puede adjuntar opcionalmente una lectura puntual de ubicación en primer plano; la dirección escrita sigue siendo obligatoria. `useDeliveryLocation.js` solicita permiso solo tras pulsar **Usar mi ubicación**, usa precisión equilibrada y limita la lectura a 15 segundos; `DeliveryLocationControls.jsx` presenta captura, cancelación y eliminación. La ubicación no modifica la dirección ni envía la solicitud; si se adjunta, sus coordenadas se envían al personal junto con ella. Los reintentos inciertos reutilizan el cuerpo original y su clave idempotente. En `/admin/deliveries`, el detalle muestra las coordenadas recibidas o **Sin ubicación adjunta**. La captura de ubicación es puntual. La estimación opcional con OSRM se describe en su propia sección. La carga de comprobantes está implementada, pero la revisión administrativa y las pruebas reales con backend/cuentas autorizadas siguen pendientes.

La configuración de Expo incluye el mensaje de permiso de ubicación en iOS. La exportación de bundles no comprueba permisos reales del sistema ni el GPS; se debe probar captura, rechazo, servicios desactivados, timeout, cancelación y reintentos en dispositivos con cuentas autorizadas. Lint, pruebas unitarias y tipos no están configurados.

En **Pedidos → Detalle del domicilio**, el cliente puede tomar una foto en iOS o Android, o elegir una imagen de la galería (un archivo en web). Ambas opciones aceptan una imagen JPEG o PNG de hasta 5 MiB y abren la misma vista previa. El permiso de cámara se pide al pulsar **Tomar foto**. Si se deniega, la galería sigue disponible. La imagen se puede quitar o reemplazar antes de confirmar el envío.

El panel consulta la liquidación en `/me/settlements/:id` y envía el comprobante a `/me/settlements/:id/transfer-payments`. Si el resultado es incierto, conserva en memoria el archivo y la clave para el reintento. **Pendiente de verificación** indica que el personal debe revisar la transferencia. La comprobación de cámara en dispositivos y del envío hasta la bandeja administrativa con cuentas de prueba sigue pendiente.


La interfaz utiliza verde profundo, oliva y crema, con detalles verdes, blancos y rojos inspirados en Manabí. La imagen de la tonga se usa únicamente como referencia de estilo; no se incorpora al contenido.

En `/admin/deliveries`, la pestaña **Transferencias** consulta pagos `transfer` de salón y domicilio porque el API no ofrece filtro por modalidad. `payments.read` permite consultar lista/detalle, `payments.receipts.read` permite cargar el comprobante autenticado y `payments.verify` habilita confirmar o rechazar. La revisión requiere referencia bancaria (confirmación) o motivo (rechazo) y conserva `Idempotency-Key` ante resultados inciertos. JPEG/PNG se previsualiza; PDF se identifica, pero no tiene visor en la app. Las pruebas reales de decisiones y almacenamiento quedan pendientes.

La pestaña **Pedidos** de `/admin/deliveries` consulta solo modalidad `delivery`, con `orders.read`; las transiciones requieren `orders.manage`. El detalle muestra destinatario, domicilio, líneas, totales e historial del backend. Iniciar preparación y despachar quedan sujetos a jornada y transferencia confirmada según el servidor. Las acciones usan versión esperada e `Idempotency-Key`; los resultados inciertos permiten consultar o reintentar la misma operación.

### Ciclo de sesión

La app valida las sesiones restauradas mediante `GET /auth/me` antes de mostrar rutas privadas. El rol del servidor determina el destino y el acceso. En móvil se usa SecureStore y en web la sesión vive en memoria.

Axios renueva los tokens una vez por sesión para varias respuestas 401 simultáneas. Cada petición puede repetirse una vez con sus datos originales. Los fallos temporales permiten reintentar y un refresh rechazado devuelve al login.

**Salir** revoca el refresh token vigente y borra la sesión local. Si no se confirma la revocación, el login muestra un aviso. **Cambiar contraseña** está disponible desde Inicio, la bandeja del mesero y el panel administrativo. Al cambiarla, el backend revoca todas las sesiones de la cuenta.

Esta entrega pasó Expo Export para web, iOS y Android, y `git diff --check`. Las comprobaciones aisladas con Axios y SecureStore simulados cubrieron renovación simultánea, conservación del cuerpo y la clave de idempotencia, cierre durante una renovación, respuesta de una cuenta anterior, fallos de red y persistencia.

- [ ] Verificar con cuentas de prueba los tres roles, la restauración en iOS y Android, el cierre remoto y el cambio de contraseña. Confirmar CI y SonarCloud para la revisión publicada.

### Recuperar el acceso por correo

Desde el login, **¿Olvidaste tu contraseña?** abre `/recover-password`. Solicita el código con tu correo, copia los 43 caracteres del mensaje y elige una contraseña nueva. El servidor entrega un código de un solo uso, válido por 15 minutos, y revoca las sesiones anteriores al confirmar el cambio. La pantalla permite pedir otro código y volver al login.

Para probar el envío real, la API necesita la migración de recuperación, `PASSWORD_RECOVERY_ENABLED=true` y un servidor SMTP configurado. Usa un buzón de prueba. En compilaciones sin Metro, `EXPO_PUBLIC_API_URL` debe apuntar a la API con el prefijo `/api/v1`. En web, agrega el origen de la app a `CORS_ORIGINS` del backend.

## Cuentas, liquidaciones y pagos

La ruta `/admin/billing` muestra las cuentas por cobrar y cobradas, cancelaciones y reembolsos. `features/admin/api/billingAdminApi.js` concentra las solicitudes Axios y la traducción de errores; `hooks/useAdminBilling.js` coordina permisos, paginación, detalle y escrituras idempotentes; `components/billing/` presenta tarjetas por mesa y cliente, el detalle con productos y totales y la acción **Cobrar**.

`accounts.read` permite listar y consultar cuentas. **Cobrar** crea la liquidación cuando falta (`settlements.manage`) y registra el efectivo con su vuelto o cierra la cuenta en cero (`payments.collect`); una transferencia pendiente se verifica desde el mismo detalle con `payments.verify`. La caja y jornada actual deben estar abiertas y todos los pedidos tienen que estar entregados; el backend valida estas condiciones. Los domicilios se cobran por transferencia y se revisan en `/admin/deliveries`.

La pantalla del cliente `/orders` ahora presenta **Mis cuentas** y **Mis pagos** consultando `/me/accounts` y `/me/payments`, con detalle paginado y estados del servidor. Cuando el pago incluye un comprobante, el cliente puede solicitarlo de forma autenticada y verlo en la app. El comprobante no se copia a almacenamiento persistente. `features/client/api/ordersApi.js` contiene estas consultas y `features/client/components/AccountPaymentHistory.jsx` presenta la sección.

Las operaciones de cobro, preparación y anulación usan `Idempotency-Key`. Ante un resultado incierto, la interfaz conserva la operación y permite consultar el recurso o reintentar con el mismo cuerpo y clave; no reenvía automáticamente. Un pago `pendingVerification` sigue esperando revisión, no significa que esté confirmado.

Esta entrega requiere validación contra una instancia y cuentas de prueba autorizadas. La exportación Expo, SonarCloud, lint, pruebas unitarias y tipos deben registrarse según los comandos disponibles y no se consideran aprobados solo por implementar el código.

## Edición de pedidos, cancelaciones y reembolsos

En **Pedidos**, abre un pedido de salón recibido y elige **Editar pedido** cuando el servidor lo permita. El editor usa un borrador independiente del carrito. También puedes cancelar directamente un pedido de salón recibido o solicitar una cancelación para los estados admitidos por la API. En domicilio, el estado del pago determina si puedes solicitarla o si la anulación corresponde al personal. Desde el detalle puedes consultar solicitudes, retirar una solicitud propia pendiente y ver el estado de un reembolso.

En **Cobros**, **Cancelaciones** permite aprobar o rechazar solicitudes. **Reembolsos** permite consultar importes autorizados y registrar una entrega en efectivo o una transferencia ya realizada. Las consultas requieren `cancellations.read` o `refunds.read`. Las acciones requieren el rol administrador y el permiso correspondiente `cancellations.decide` o `refunds.execute`.

Cada escritura pide confirmación y usa una clave de idempotencia. Si el resultado queda incierto, consulta el estado antes de reintentar. La app conserva la clave y el cuerpo original en memoria por usuario y recurso. Si el servidor confirma la operación pero falla la recarga, actualiza la consulta.

## Gestión de jornada y caja

Pestañas del administrador: Inicio, Pedidos, Mesas, Finanzas y Más. El inicio muestra jornada y caja, ventas y ganancia de hoy y **Requiere tu atención** con accesos directos. `/admin/orders` reúne los pedidos de salón y domicilio de la jornada y las direcciones por aprobar. `/admin/operations`, `/admin/billing`, `/admin/deliveries`, `/admin/inventory`, `/admin/products`, `/admin/clients`, `/admin/users` y `/admin/rewards` viven en Más, agrupadas por Operación, Catálogo, Personas y Fidelidad. `/admin/finance` y `/admin/expenses` presentan ingresos, gastos y ganancia.

`features/admin/api/operationsAdminApi.js` contiene las llamadas a `/admin/operations`. `hooks/useAdminOperationsManagement.js` aplica permisos, carga y conciliación de escrituras; `screens/OperationsScreen.jsx` presenta los controles e historial. `operations.read` habilita consultas; `operations.open` permite aperturas; `operations.manage` permite editar zona horaria, horarios y ventana de edición de pedidos; `operations.closeCash` y `operations.closeDay` habilitan cada cierre por separado.

La caja requiere una jornada abierta. El cierre muestra ingresos, devoluciones, transferencias confirmadas y los grupos de bloqueos del backend. El usuario registra el efectivo contado en dólares, que se convierte a centavos; si difiere del saldo esperado se exige un motivo. Antes de guardar se consulta de nuevo la vista previa. La caja cerrada conserva un registro inmutable con saldo esperado, conteo y diferencia.

El cierre de jornada muestra conteos, bloqueos paginados, acciones de limpieza previstas y reembolsos pendientes. El usuario confirma de forma explícita y el backend valida de nuevo las condiciones y ejecuta la limpieza. La API no ofrece un listado general de jornadas: las históricas se consultan por UUID; las cajas sí tienen listado paginado y filtros por estado o UUID de jornada. La apertura excepcional de la jornada actual con fechas anteriores pendientes no se realiza automáticamente ni forma parte de esta etapa.

Las aperturas sin clave idempotente consultan el estado actual ante un resultado incierto y no se repiten automáticamente. Los cierres conservan el mismo cuerpo y `Idempotency-Key`; ante incertidumbre se consulta primero el registro inmutable y, si no existe, se ofrece el reintento explícito idéntico. Un cambio en la vista previa exige revisar y confirmar de nuevo.

En el modal de `/admin/tables`, una cuenta con `participants.manage` puede finalizar participaciones aprobadas. La pantalla vuelve a consultar el estado antes de confirmar; el backend bloquea el cierre de la cuenta si aún hay consumos pendientes. La respuesta y los rechazos del servidor se muestran directamente.

- [ ] Probar apertura de jornada/caja, edición de configuración, permisos y conflictos con cuentas de prueba.
- [ ] Probar cierres permitidos y bloqueados, conteos con diferencia, reintentos idempotentes e historial contra el backend.
- [ ] Probar finalización administrativa de participantes con consumos pendientes y saldados.
- [ ] Confirmar CI y SonarCloud para esta revisión y registrar qué plataformas físicas se probaron.

La exportación Expo y `git diff --check` deben registrarse para esta revisión. No hay scripts de lint, pruebas unitarias ni comprobación de tipos configurados.

Para esta entrega, Expo Export generó correctamente los bundles web, Android e iOS y `git diff --check` pasó. La suite `RUN_POSTGRES_E2E=1 npm run test:e2e -- test/table-access-postgres.e2e-spec.ts` del backend vecino pasó 41 pruebas sobre su base desechable; esto valida el backend aislado, no una conexión frontend/backend en dispositivos. No se probaron cuentas reales ni dispositivos. SonarCloud se consultó: el último análisis disponible es del 16 de noviembre de 2026, revisión `e1fdab46fa155cde904cae87420b278e4d257e9f`, con Quality Gate OK y 28 issues abiertos. Ese análisis no incluye esta revisión, así que su puerta queda pendiente para estos cambios. Lint, pruebas unitarias y tipos no están configurados en este frontend.

## Puntos y recompensas

Desde Inicio, el cliente registrado abre **Mis puntos y recompensas** (`/rewards`). La pantalla consulta `GET /me/points`, la configuración pública y el catálogo disponible en `/rewards`; permite recorrer los movimientos propios con filtro por tipo y páginas de 20. También lista sus canjes, con filtros por estado y páginas de 20. Desde una visita con participación aprobada puede solicitar una recompensa; la solicitud reserva los puntos y queda pendiente de decisión administrativa. Los canjes pendientes se pueden cancelar. El estado y los motivos se presentan según la respuesta del servidor.

La administración encuentra el módulo en la pestaña **Puntos** y en la acción rápida del panel (`/admin/rewards`). `points.read` permite consultar configuración, saldos e historial por UUID de cliente; `points.configure` permite habilitar el programa y definir una tasa entera de 1 a 1000 puntos por dólar. El acceso desde `/admin/users` abre la consulta para un usuario si el backend provee su `clientId`.

Con `rewards.read` se consulta el catálogo administrativo con búsqueda, filtro por estado y páginas de 20. `rewards.manage` permite crear una recompensa asociada a un producto disponible y editar su nombre, descripción, costo, estado y orden. La edición envía la versión actual (`expectedVersion`) y no permite cambiar el producto asociado. Las escrituras usan claves `Idempotency-Key`; si la respuesta queda incierta, la app conserva el cuerpo y la clave en memoria y permite repetir exactamente esa solicitud. Un conflicto de versión conserva el borrador para rebasarlo sobre el detalle actualizado.

`features/client/api/redemptionsApi.js` concentra consulta, detalle, solicitud y cancelación del cliente. `hooks/useClientRedemptions.js` coordina páginas, filtros, comprobación de participación aprobada, versiones de recompensa, estados inciertos y reintentos. La solicitud vuelve a consultar la recompensa pública y envía su versión actual con `Idempotency-Key`; cancelar consulta el estado individual antes de enviar. Las operaciones inciertas conservan en memoria el mismo cuerpo y clave, y permiten consultar el estado o reintentar explícitamente. No se generan canjes automáticamente al reconocer un QR.

La sección **Solicitudes de canje** de `/admin/rewards` requiere `redemptions.read` para consulta y detalle; `redemptions.manage` habilita aprobar o rechazar. `features/admin/api/redemptionsAdminApi.js` centraliza esas solicitudes y `hooks/useAdminRedemptions.js` coordina filtros, paginación, preconsulta del estado, idempotencia y reconciliación. El rechazo exige motivo de 1–500 caracteres. El detalle presenta el historial entregado por el backend. Aprobar confirma el consumo de puntos y el backend crea el pedido asociado.

Las escrituras reales contra cuentas de prueba, las comprobaciones por rol y el análisis SonarCloud de esta revisión siguen pendientes. No se realizaron pruebas en dispositivos ni se verificó la integración contra una instancia de backend en esta entrega.

Verificación de esta entrega: se generaron bundles Expo web, Android e iOS y `git diff --check` pasó. Esas comprobaciones validan la compilación/exportación, no los flujos reales del backend. No se probaron dispositivos ni escrituras con cuentas reales. El último Quality Gate consultado es `OK`, del 19 de noviembre de 2026 para la revisión `88646c2c06774d300f85127efc86c0de691aab6b`; no corresponde a estos cambios, por lo que queda pendiente un análisis SonarCloud de esta revisión. Este frontend no tiene scripts de lint, unit tests ni tipos configurados.
