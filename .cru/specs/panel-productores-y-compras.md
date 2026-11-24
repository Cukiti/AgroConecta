# Panel de productores y compras de demostración · T-028

2026-11-05. El usuario pide comenzar la etapa de panel de productores, catálogo para clientes y compra. Acuerda **pago simulado** y **retiro coordinado con el productor** para la primera entrega. La operación `spec` define el recorrido y su implementación posterior.

## Base existente y resultado esperado

El productor ya edita su perfil, productos, fotos, precios e inventario en `/productor/perfil` y `/productor/productos`. El público ya explora `/productores`, `/productores/[id]` y `/productos/[id]`. La API ofrece `/api/v1/producer/profile`, `/api/v1/producer/products`, `/api/v1/producers` y `/api/v1/products/:id`. El servicio Firestore ya tiene transacciones con `FirestoreStore.run` y `UnitOfWork`. Se reutilizan estas rutas, los contratos Zod, las sesiones y los controles de moderación. Las rutas de compras descritas abajo son propuestas nuevas.

El recorrido de la demo comienza con un productor aprobado que publica un producto con stock. Un cliente lo encuentra, agrega una cantidad al carrito, revisa el total y confirma un pago simulado. El pedido se guarda y aparece en ambas cuentas. El productor lo confirma, lo prepara y lo marca listo para retiro. El cliente ve el progreso y el productor registra que lo entregó al retirarlo. El inventario refleja la compra.

## Pantallas y reglas

| Persona | Pantallas | Resultado |
| --- | --- | --- |
| Productor | Nuevo `/productor`, con accesos a perfil, productos y pedidos | Ver el estado de aprobación, productos activos, productos agotados y pedidos por atender. Usar datos reales del entorno y estados vacíos claros. El productor pendiente conserva perfil y productos privados. |
| Visitante o cliente | Nuevo `/productos`, más las fichas públicas existentes | Buscar por nombre o productor y filtrar por categoría y disponibilidad. Mantener paginación y consultar el conjunto público, no solo la página cargada. Mostrar precio DOP, unidad, productor y disponibilidad. Un visitante puede explorar y debe iniciar sesión para guardar su carrito. |
| Cliente | Nuevo `/carrito`, resumen en `/checkout/[producerId]` y `/cuenta/pedidos/[id]` con listado `/cuenta/pedidos` | Agregar, cambiar cantidades y quitar. El carrito persiste por cuenta. Agrupar por productor y confirmar cada grupo por separado. Ver subtotal, total, retiro y etiqueta visible «Pago simulado · no se realizará ningún cobro». Ver los pedidos propios y su estado. |
| Productor | Nuevos `/productor/pedidos` y `/productor/pedidos/[id]` | Ver pedidos propios con identificador, fecha, productos, cantidad, total y estado. Confirmar, preparar, indicar que está listo y registrar el retiro. |

Agrupar y confirmar por productor es una decisión de diseño para la primera demo. Permite comprar a productores distintos desde un carrito y conservar pedidos independientes. Para marcar el pedido listo, el productor debe escribir una nota de hasta 500 caracteres con el lugar y horario de retiro. Antes de confirmar, el cliente ve que el retiro se coordinará después y que cuesta DOP 0 en la demo. La nota se muestra como texto a las partes del pedido.

## Stock, dinero y estados

- Mantener DOP y unidades existentes. Usar aritmética exacta con centavos y cantidades escaladas a tres decimales por peso. Docena y saco admiten cantidades enteras. Calcular cada línea en el servidor, redondear al centavo más próximo con empates hacia arriba y sumar líneas redondeadas. Mostrar la misma regla en resumen y pedido.
- Agregar al carrito expresa intención. El stock se descuenta al confirmar la simulación mediante una transacción Firestore que relee sesión/propiedad, productor, producto, visibilidad, unidad, precio y cantidad disponible. Si cambió el precio o no hay stock, responder con los datos nuevos y pedir revisar el carrito antes de volver a confirmar. Evitar valores negativos y confiar en el total calculado por el servidor.
- Confirmar un grupo crea un pedido, guarda líneas con nombre, unidad, precio y cantidades del momento, descuenta stock y quita solo esas líneas del carrito dentro de la misma transacción. Acotar cantidad de líneas por grupo. La clave de idempotencia pertenece al cliente y al intento de confirmación. Repetir la misma solicitud devuelve el mismo pedido y una clave con datos distintos se rechaza. Una simulación rechazada conserva carrito y stock y no crea pedido.
- Estados de pedido: `PENDING` → `CONFIRMED` → `PREPARING` → `READY_FOR_PICKUP` → `DELIVERED`. `CANCELLED` es terminal y se permite desde `PENDING` por el cliente o por el productor que rechaza. Cancelar repone stock exactamente una vez en una transacción, incluso si el producto quedó oculto o dado de baja. Si la reposición es incompatible con el inventario, la operación entera se rechaza y el pedido sigue pendiente. Confirmación y cancelación simultáneas se resuelven contra el estado vigente. La cancelación posterior a confirmar y las correcciones de entrega quedan como excepciones futuras.
- Mantener el resultado del pago simulado separado del estado de preparación. Un pedido cancelado muestra la anulación simulada. No hay campos de tarjeta, cobros, reembolsos monetarios ni reserva con temporizador en esta fase. La compra y reposición sí modifican inventario en el entorno de demo. Probar con emulador y productos de ensayo. La activación en un entorno compartido requiere habilitar explícitamente el modo demo y decidir qué catálogo de ensayo usar.
- Clientes solo consultan y cancelan pedidos propios. Productores solo consultan sus pedidos y solo los aprobados y activos gestionan estados. Ocultar un producto impide comprarlo de nuevo y conserva las líneas históricas. Una suspensión posterior bloquea nuevas ventas y cambios del productor, y el cliente conserva acceso a su pedido. Registrar actor y fecha de cada cambio de estado.

## Contratos propuestos

- `GET /api/v1/products` para búsqueda pública paginada con `q`, `categoryId` y disponibilidad. Aplicar los criterios de visibilidad existentes y filtrar antes de paginar.
- `GET /api/v1/customer/cart`, `PUT /api/v1/customer/cart/items/:productId`, `DELETE /api/v1/customer/cart/items/:productId`. El servidor valida cantidades, unidades y propiedad del carrito.
- `GET /api/v1/customer/checkout/:producerId` devuelve el resumen actual y su versión. `POST /api/v1/customer/checkout` recibe productor, clave de idempotencia, versión y acción de pago simulado. Devuelve el resultado aprobado o rechazado. Ante un conflicto de precio o contenido, se solicita un resumen nuevo antes de confirmar. Ante falta de stock o retiro de un producto, el carrito muestra la disponibilidad actual para ajustar la selección. Enviar solo el grupo seleccionado.
- `GET /api/v1/customer/orders[/:id]`, `POST /api/v1/customer/orders/:id/cancel`, `GET /api/v1/producer/orders[/:id]`, `PATCH /api/v1/producer/orders/:id/status`. Listados paginados, contratos Zod compartidos, validación de rol y propiedad del lado servidor y guardas de origen y CSRF para mutaciones. Consultas de cliente y productor separadas.
- Persistencia Firestore mediante el backend NestJS. Carritos por cliente, pedidos con índices para consulta por comprador/productor e historial de estados. Contratos nuevos no cambian respuestas existentes. El backend PostgreSQL se conserva para sus flujos actuales. Esta primera implementación de compras se verifica con Firestore y las rutas nuevas deben quedar explícitamente indisponibles donde el modo de compras no esté habilitado.

## Alcance respecto al Word

Cubre el recorrido básico de HU-10 (búsqueda y filtros definidos aquí), HU-11 (carrito), HU-14 (gestión), HU-15 (seguimiento) y una modalidad de HU-22 (retiro). HU-12 queda demostrada como simulación y sus criterios de proveedor real, cobro y reserva temporal siguen pendientes. HU-16, entregas con tarifas, administración de pedidos, mayoreo, reseñas, chat y estadísticas quedan para etapas posteriores. El Word, responsables y DoD original conservan su trazabilidad. La revisión visual sigue a cargo del usuario.

## Implementación y verificación

1. **T-029 · Panel, catálogo y carrito.** Conectar accesos del productor, añadir búsqueda pública y un carrito persistente por cuenta con grupos. Verificar permisos, productos ocultos y agotados, cantidades por unidad, paginación y estados vacíos en móvil y escritorio. El botón de confirmar compra se habilita al integrar T-030.
2. **T-030 · Checkout simulado y pedido.** Depende de T-029. Verificar con Firestore emulado un pago aprobado, uno rechazado, precio cambiado, producto oculto, stock insuficiente, dos clientes por la última unidad y doble envío de la confirmación. Comprobar inventario y carrito tras cada caso.
3. **T-031 · Pedidos y retiro.** Depende de T-030. Conectar listados/detalle para ambos roles, cambios de estado y nota de retiro. Verificar que un tercero no pueda leer o cambiar pedidos, que una cancelación reponga una sola vez y que el recorrido completo se pueda mostrar en móvil y escritorio con datos de ensayo.

T-029 a T-031 completadas en local. La evidencia de la prueba de extremo a extremo está en [T-031](../evidence/t031-pedidos.md). T-016 conserva sus pendientes de entrega y revisión.
