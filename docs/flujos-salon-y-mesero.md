# Flujos de cliente, mesero y administrador

Especificación del rediseño de los flujos del cliente y del mesero. Cada fase se entrega en su propio PR con pruebas.

## Estados de la mesa

| Estado            | Cuándo                                                                                                          | Qué ve el mesero                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Libre             | Sin visita abierta                                                                                              | Mesa en gris                            |
| Ocupada           | Visita abierta con al menos un cliente aprobado                                                                 | Mesa en verde con el total de la cuenta |
| Requiere atención | Ocupada y con algo pendiente: solicitud de ingreso, pedido nuevo o adicional sin confirmar, o cuenta solicitada | Punto rojo y notificación               |

La mesa vuelve a **Libre** cuando todas las cuentas de la visita están pagadas, no hay pedidos en curso y la visita se cierra. El cierre es automático al registrar el último pago; el mesero también puede cerrarla.

## QR fijo por mesa

- Cada mesa tiene un QR impreso que no cambia entre visitas. Solo se regenera si el administrador lo invalida (por ejemplo, si se filtró).
- Al escanearlo, el cliente queda asociado a esa mesa: si está libre, su solicitud abre la visita; si ya está ocupada, se suma a la visita actual.
- Sin cámara o sin QR, el cliente elige su mesa de la lista de mesas (libres y ocupadas) y la solicitud llega marcada "Sin QR".
- En ambos casos el mesero confirma que la persona está en la mesa antes de que pueda pedir.

## Flujo del cliente

1. Escanea el QR de la mesa o la elige de la lista.
2. Espera la confirmación del mesero ("El mesero confirmará que estás en la mesa").
3. Elige productos del menú, revisa el carrito y envía el pedido. Al enviarse con éxito, el carrito se vacía y se muestra el seguimiento.
4. Sigue el pedido: recibido, en preparación, listo, entregado. Recibe una notificación en cada cambio ("Tu pedido ya se está preparando").
5. Puede pedir más cuantas veces quiera; cada pedido adicional avisa al mesero.
6. Toca "Pedir la cuenta", ve el detalle (productos, cantidades, precios y total) y paga.

En domicilio el seguimiento y las notificaciones son iguales; la diferencia es la dirección aprobada y el pago por transferencia.

## Flujo del mesero

1. Abre el tablero de mesas: libres, ocupadas y con punto de atención.
2. Recibe una notificación cuando una mesa requiere atención.
3. Toca la mesa y ve, en una sola pantalla:
   - solicitudes de ingreso, con la marca "Sin QR" cuando corresponda, para aprobar o rechazar;
   - pedidos nuevos o adicionales con su comanda (productos, cantidades, notas para cocina), para confirmar, editar o cancelar;
   - el avance de cada pedido: iniciar preparación, listo, entregado;
   - la cuenta de la mesa y los pagos, para cobrar en efectivo o verificar la transferencia.
4. Al cobrar el último saldo, la mesa vuelve a Libre.

## Cambios al pedido

Un pedido cambia mientras la mesa está ocupada; cada caso se resuelve con una sola acción:

| Situación | Quién | Cómo |
| --- | --- | --- |
| Quiere algo más | Cliente | "Pedir algo más" crea un pedido adicional en la misma mesa y avisa al mesero |
| Quiere algo más y se lo pide al mesero | Mesero | "Agregar a la mesa": elige al cliente de la mesa y los productos; el pedido nace confirmado |
| Producto que no está en el menú (agua, hielo, pan) | Mesero | Puede elegir cualquier producto activo, incluidos los ocultos del menú del cliente; el administrador los crea como productos ocultos |
| Cambiar cantidades o quitar un producto | Cliente o mesero | Mientras el pedido está en "Recibido", se edita en el mismo pedido |
| Cancelar antes de preparar | Cliente o mesero | Cancelación directa mientras está en "Recibido" |
| Cancelar después de iniciar la preparación | Cliente | Solicita la cancelación; el mesero o el administrador la aprueba o la rechaza |

## Flujo del administrador

1. **Inicio:** solo lo esencial del día: jornada y caja, ventas, mesas ocupadas o con atención y pedidos activos.
2. **Mesas:** crear, editar, activar o desactivar mesas; generar e imprimir su QR fijo; ver el estado de cada una en vivo.
3. **Finanzas:** registrar gastos (categoría, monto, fecha y nota), ver ingresos (pagos confirmados), gastos y ganancia por día, semana o mes.
4. **Operación existente:** productos, inventario, usuarios, domicilios y puntos, con pantallas más limpias.

## Tiempo real

- Las pantallas que dependen de otro rol (pedidos, mesas, cuentas, tablero) se actualizan solas cada 5 segundos mientras están visibles, con `useLivePolling` (`src/shared/hooks/useLivePolling.js`).
- Las notificaciones push avisan al cliente de los cambios de su pedido y al mesero de las mesas que requieren atención.

## Reglas de interfaz

- Una acción principal por pantalla; los textos de 15 a 17 puntos y títulos de 20 a 24.
- Colores y espaciado de la paleta existente (`src/shared/theme/palette.json`) con clases de NativeWind.
- Al terminar una acción con éxito se limpia el estado temporal (carrito, avisos, botones de reintento) y se muestra el resultado.
- Un error se muestra en un solo mensaje claro con la acción para resolverlo; nunca varios avisos a la vez.
- Los detalles de pedido y cuenta muestran cada producto con nombre, cantidad, precio unitario y subtotal, y el total destacado.

## Cambios de backend

- QR permanente por mesa en lugar de un QR por visita, y apertura de la visita a partir de la primera solicitud aprobada.
- Lista de mesas para el cliente con su estado (libre u ocupada).
- Estado "requiere atención" por mesa, calculado a partir de solicitudes pendientes, pedidos sin confirmar y cuentas solicitadas.
- Endpoint "pedir la cuenta" para el cliente.
- Edición de pedidos por el personal mientras están en "Recibido" y pedidos creados por el mesero para un cliente de la mesa, con productos ocultos del menú.
- Notificaciones push de cambios de pedido para el cliente (salón y domicilio) y de atención para el mesero.
- Cierre automático de la visita al saldar todas las cuentas.
- Gastos del negocio y reporte de ingresos, gastos y ganancia para el administrador.

## Fases

1. **Cliente en salón:** QR fijo o mesa manual, confirmación del mesero, pedido con carrito que se vacía al enviarse, seguimiento y pedidos adicionales.
2. **Mesero:** tablero de mesas con atención, detalle de mesa con comanda, aprobación de ingresos, edición y avance de pedidos, notificaciones.
3. **Cuenta y pago:** pedir la cuenta, detalle claro, pago en efectivo o transferencia, cierre automático de la mesa; domicilio con el mismo seguimiento.
4. **Administrador:** inicio con lo esencial, gestión de mesas con QR y finanzas (gastos, ingresos y ganancia).
