# T-031 · Pedidos y retiro

2026-11-05. **Mis pedidos** y **Panel del productor → Pedidos** muestran listados paginados con fecha, productos, cantidades, total y estado. El recibo de checkout enlaza al detalle del cliente. El panel cuenta los pedidos pendientes. Los dos roles pueden consultar el detalle y el historial de sus propios pedidos y actualizar la vista.

El productor aprobado confirma, comienza a preparar, marca listo para retiro con una nota de lugar y horario de hasta 500 caracteres, y registra la entrega. El servidor registra el actor y la fecha de cada cambio. El cliente ve la nota en el detalle del pedido. El productor suspendido conserva consulta de los pedidos previos y pierde la capacidad de cambiarlos.

Mientras el pedido está pendiente, el comprador puede cancelarlo y el productor puede rechazarlo. Firestore repone las cantidades de las líneas históricas, incluso si el producto quedó oculto o dado de baja, anula el pago simulado y guarda la cancelación en una sola transacción. Un reintento devuelve el estado cancelado y conserva el historial y el stock. Si falta el producto, la unidad es incompatible o la reposición excede el límite de inventario, se mantiene el pedido pendiente y se informa el conflicto.

## Comprobaciones

- Tipos y lint con salida 0. `npm run test:firestore` con 17 pruebas aprobadas en el emulador. Verificó consultas y modificaciones propias, rechazo a terceros y a CSRF inválido, paginación, estados consecutivos, nota inválida y nota compartida, suspensión, cancelaciones simultáneas, inventario repuesto exactamente una vez y conservación de la baja lógica. Comprobó que un exceso de inventario al reponer mantiene el pedido pendiente.

- `npm run test:integration` con `B7_BROWSER=Edge`, build nuevo y Firestore emulado, salida 0. Pasaron 48 comprobaciones y 14 auditorías axe sin infracciones detectadas. Se comprobó compra, consulta en ambas cuentas, preparación, nota de retiro, entrega y un segundo pedido cancelado con reposición. Listado y seguimiento a 360, 768 y 1280 px. [Informe Edge](t031-integracion.json)

## Continuidad

La etapa queda en local con el modo de compras de demostración. La revisión visual del usuario y la entrega al entorno compartido siguen pendientes.

## Activación en el enlace principal · 2026-11-05

A petición del usuario se publicó el commit c207147f7ed55566866d3f6516e898f5849a5035. CI push 42105246129 y PR 42105254915 aprobadas. Cloud Build 746fd4ba-af05-4f9b-927e-0173086d9005 SUCCESS, digest sha256:32be6a2437a86aba92f321eb88f7eb6b5e25610075a11da589346d2dea242792. Cloud Run agroconecta-shop-c207147 al 100 % con SHOPPING_DEMO_ENABLED=true. Firebase Hosting principal 0e24d3e43a752e7f.

Verificación pública de lectura: portada canónica 200 y private, no-store. API de compras 200 con enabled=true. Catálogo 200 con cero productos públicos en el momento de la comprobación. Carrito sin sesión devuelve 401 y muestra el acceso requerido en Edge a 360 px. El enlace Productos abre el catálogo desde la portada. La prueba no creó pedidos ni cambió inventario. El recorrido autenticado sigue respaldado por el ensayo previo con Firestore emulado.
