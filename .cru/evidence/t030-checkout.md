# T-030 · Checkout y creación de pedidos de demostración

2026-11-05. El carrito abre el resumen de cada productor en `/checkout/[producerId]`. El servidor calcula las líneas y el total en DOP con aritmética entera. Redondea cada línea al centavo más próximo con empates hacia arriba. El costo de retiro es DOP 0.00 y la pantalla identifica el pago como simulado.

La confirmación lee sesión, carrito, productor, producto, precio, unidad y stock en una transacción Firestore. Si aprueba la simulación, crea un pedido `PENDING` con las líneas y los precios del momento, descuenta inventario, incrementa la versión de los productos y quita el grupo confirmado del carrito. Si se rechaza la simulación, conserva carrito e inventario. Una clave de intento por cliente permite recuperar el mismo resultado tras un reintento. Una clave ya usada con datos distintos produce un conflicto. El navegador conserva el intento pendiente en la pestaña para poder reanudarlo tras una respuesta interrumpida.

Cuando cambia el resumen, la pantalla pide revisarlo otra vez. Cuando falta inventario o se oculta un artículo, el carrito permite ver la disponibilidad vigente y corregir la selección. El modo de compras se activa explícitamente con `SHOPPING_DEMO_ENABLED=true` en un entorno de ensayo.

## Verificación

- `npm run typecheck`, `npm run lint` y `npm run test:firestore` terminaron con salida 0. Firestore aprobó 17 pruebas. El caso de checkout comprobó resumen DOP y redondeo por línea, ausencia de sesión y rol indebido, CSRF, rechazo sin efectos sobre el pedido, carrito o stock, precio cambiado, ocultación, stock insuficiente, dos compradores disputando las últimas cantidades, repetición de solicitud, conflicto de clave y persistencia de la única orden con su historial inicial.

- `npm run test:integration` con `B7_BROWSER=Edge`, build nuevo y Firestore emulado, salida 0. Pasaron 41 comprobaciones y 12 auditorías axe sin infracciones detectadas. Se verificó el checkout a 360, 768 y 1280 px, el costo de retiro, el rechazo y la aprobación desde la interfaz, el descuento de stock y la conservación del otro grupo del carrito. [Informe Edge](t030-integracion.json)

## Continuidad

La implementación queda en local. La revisión visual del usuario sigue pendiente. T-031 conecta las vistas de pedidos y los cambios de estado para coordinar el retiro.
