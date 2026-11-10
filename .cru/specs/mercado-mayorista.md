# Mercado al por mayor

2026-11-10. El usuario pidió que publicar, explorar y pedir se sientan un mercado profesional, y que el cliente pida a gran escala. Entrevista: presentaciones, cuadrícula de productos más pantalla de productores, chat solo dentro del pedido, y construcción por partes.

## Objetivo

Un productor publica mercancía como caja, saco, docena o unidad, y un cliente la encuentra en una cuadrícula, pide cantidades enteras y coordina ese pedido por chat.

Fuera de alcance: pago real, tarjeta, reembolso, tramos de precio, varias presentaciones en un mismo producto, chat antes de existir un pedido, fotos o archivos en el chat, WhatsApp, reseñas, estadísticas, notificaciones push, consola de pedidos para el administrador y cerrar la Definition of Done (T-016 sigue bloqueada). El pago de la demo sigue simulado y etiquetado.

## Comportamiento

Cuando alguien abre la portada, no aparece «Conexión del entorno» ni «Comprobar conexión». El valle, la acción según la sesión y «Conoce a quienes cultivan» se conservan.

Cuando alguien abre `/productos`, ve una cuadrícula de tarjetas. Cada tarjeta muestra foto, nombre, precio en DOP, presentación, productor y si se puede pedir. Puede filtrar por categoría y por disponibilidad, y buscar por nombre. `/productores` sigue siendo la pantalla de fincas. Un producto agotado o con stock por debajo del mínimo se ve y no se puede agregar.

Cuando un productor pendiente o aprobado abre `/productor`, el botón principal es **Publicar producto** y lleva a `/productor/productos/nuevo`. El formulario pide foto, nombre, categoría, presentación, precio por presentación, stock y mínimo. Antes de guardar, muestra la tarjeta como se verá en el mercado y dice si quedará privado o público. Un fallo de foto o de categorías conserva lo escrito. Rechazo y suspensión no ofrecen guardar.

La presentación es una sola por producto:

| Presentación | Piezas dentro | Cantidad que pide el cliente |
| --- | --- | --- |
| Unidad | 1, no se pregunta | Unidades enteras |
| Docena | 12, se muestra y no se edita | Docenas enteras |
| Caja | El productor escribe un entero de 1 o más | Cajas enteras |
| Saco | El productor escribe un entero de 1 o más | Sacos enteros |

El precio es el de una presentación, en DOP. El mínimo es un entero de 1 o más. El stock es un entero de 0 o más. Si el stock es menor que el mínimo, la tarjeta dice que no alcanza y no entra al carrito. Vender el mismo cultivo en caja y en saco son dos publicaciones.

Libra y Quintal ya publicados siguen comprándose con su regla actual. El formulario nuevo no los ofrece. Al editar uno de esos productos, hay que elegir presentación antes de guardar. No se convierten solos.

Cuando el productor abre `/productor/productos`, ve sus tarjetas con foto, presentación, precio, stock y si están públicas, privadas o agotadas. Puede editar, ocultar y corregir el stock. Ocultar saca el producto del mercado y conserva los pedidos ya hechos. Otro productor no ve ni cambia esa mercancía.

Cuando un cliente arma el pedido, elige cantidades enteras desde el mínimo hasta el stock. Carrito, checkout y los dos listados de pedidos dicen la presentación: «12 cajas · RD$ …». El servidor rechaza un mínimo no cumplido, un decimal y una cantidad mayor que el stock. Si falta mercancía, muestra lo que queda y no confirma. El pago sigue siendo simulado. La idempotencia y los estados actuales del pedido se conservan.

Cuando el cliente o el productor abren el detalle de su pedido, ven el hilo de ese pedido. Pueden escribir texto. Los dos ven el mismo historial, con autor y hora. Un tercero no lo lee ni lo escribe. Escribir no cambia el estado del pedido. En `DELIVERED` o `CANCELLED` el hilo se lee y ya no se escribe. Un productor suspendido puede leer y no escribir. El pedido puede avanzar sin ningún mensaje.

## Casos límite

- Catálogo vacío: la cuadrícula explica que todavía no hay productos y enlaza a productores.
- Cuenta pendiente: publica en privado y la tarjeta no sale en `/productos`.
- Sin foto, precio vacío, piezas vacías en caja o saco, mínimo 0 o stock negativo: no guarda y señala el campo.
- Dos clientes piden las últimas cajas: solo una confirmación descuenta; la otra muestra el stock nuevo.
- Repetir la confirmación del checkout devuelve el mismo pedido.
- Producto en libra ya guardado: se lista, se pide por peso y no exige presentación hasta que el productor lo edite.
- Chat con el pedido cerrado, sin sesión, con otro rol o con un pedido ajeno: no envía. El historial propio sigue visible para las dos partes.

## Archivos e interfaces

Portada: `apps/web/app/page.tsx`. El bloque sale de ahí; `connection-check.tsx` deja de usarse.

Mercado: `apps/web/app/productos/page.tsx`, `apps/web/app/components/public-catalog.tsx`, `apps/web/app/productos/[id]/page.tsx`. Productores se quedan en `apps/web/app/productores/page.tsx` y `apps/web/app/productores/[id]/page.tsx`.

Publicar y mis productos: `apps/web/app/components/producer-dashboard.tsx`, `product-editor.tsx`, `products-workspace.tsx`, rutas `apps/web/app/productor/page.tsx`, `productor/productos/page.tsx`, `productor/productos/nuevo/page.tsx` y `productor/productos/[id]/editar/page.tsx`.

Pedido: `apps/web/app/carrito/page.tsx`, `checkout/[producerId]/page.tsx`, `cuenta/pedidos/page.tsx`, `cuenta/pedidos/[id]/page.tsx`, `productor/pedidos/page.tsx` y `productor/pedidos/[id]/page.tsx`.

API de la demo, en `apps/api/src/firestore/controller.ts`: `GET /api/v1/products`, `GET /api/v1/products/:id`, `POST/PATCH /api/v1/producer/products`, carrito y checkout de cliente, pedidos de cliente y de productor. Contratos en `packages/contracts`. Catálogo de unidades en `apps/api/src/products/initial-catalog.ts`: se añaden Caja y Unidad como conteo entero, sin conversión. Firestore guarda en el producto `presentation` (`unidad`, `docena`, `caja`, `saco`), `piecesPerPresentation`, `minimumQuantity` y el stock en presentaciones enteras. Los productos viejos sin `presentation` conservan Libra o Quintal.

Chat nuevo, solo con compras de demostración habilitadas: `GET/POST /api/v1/customer/orders/:id/messages` y `GET/POST /api/v1/producer/orders/:id/messages`. Texto de 1 a 1000 caracteres, sin HTML. Cada mensaje guarda pedido, autor, rol, texto y fecha. Índice por pedido y fecha.

El mismo ambiente visual ya usado: colores de la portada, controles pixel y tarjetas. A 360 px la cuadrícula es una columna y **Publicar producto** queda visible sin buscarlo.

## Verificación end-to-end

`npm run test:integration` con `B7_BROWSER=Edge`, más `npm run test:firestore` en las tareas que cambian datos. El recorrido de ensayo: un productor aprobado publica una caja de 24 con mínimo 5; la tarjeta sale en `/productos`; un cliente pide 5 cajas y no puede pedir 4 ni más que el stock; el pedido dice «5 cajas»; los dos escriben en el hilo y un tercero no entra; al marcar entregado, el hilo queda de solo lectura. La portada no contiene «Conexión del entorno».

## Tareas

1. **T-036** Quitar el diagnóstico de conexión de la portada.
2. **T-037** Cuadrícula de productos, conservando productores. Depende de T-036.
3. **T-038** Publicar por presentación y botón principal. Depende de T-037.
4. **T-039** Mis productos, con editar, ocultar y stock. Depende de T-038.
5. **T-040** Pedido en presentaciones enteras, con mínimo y stock. Depende de T-038.
6. **T-041** Chat de texto dentro del pedido. Depende de T-040.

T-039 y T-040 pueden hacerse en sesiones distintas; T-040 no espera a T-039. No se publica la demo al cerrar una tarea: eso queda para cuando el usuario lo pida.
