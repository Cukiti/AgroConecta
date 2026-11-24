# T-029 · Panel, búsqueda y carrito

2026-11-05. Se integró el panel `/productor` con estado de aprobación, resumen de productos activos y agotados y enlaces a perfil, inventario y pedidos. El enlace de pedidos muestra el estado de la etapa hasta que se implemente T-031.

La búsqueda `/productos` aplica nombre de producto o productor, categoría y disponibilidad antes de paginar. Reutiliza las reglas públicas del catálogo. El listado se vuelve a consultar al buscar o cambiar de página y las fichas existentes conservan el sondeo de stock.

El carrito `/carrito` persiste en Firestore por cliente, con hasta 50 productos agrupados por productor. El servidor vuelve a comprobar visibilidad, inventario y escala de la unidad al guardar una cantidad. Un producto oculto puede retirarse del carrito sin exponer sus datos. Guardar el carrito conserva el stock hasta la futura confirmación en T-030. Las mutaciones requieren origen y CSRF válidos. El módulo se habilita explícitamente en la API con `SHOPPING_DEMO_ENABLED=true`.

## Comprobaciones

- `npm run typecheck`, `npm run lint` y la compilación de API y web en la integración terminaron con salida 0.
- `npm run test:integration` con `B7_BROWSER=Edge`, build nuevo y Firestore emulado. Pasaron 37 comprobaciones y 11 auditorías axe sin infracciones detectadas. Se comprobó panel, búsqueda y carrito a 360, 768 y 1280 px. La prueba cubrió paginación con dos productores, cantidad decimal por peso, rechazo de fracción en docenas y de exceso de stock, persistencia al recargar, separación de dos clientes, rol y CSRF, retirada de producto oculto y conservación del inventario. [Informe Edge](t029-integracion.json)

- `npm run test:firestore`, 16 pruebas aprobadas. Verifica que el modo desactivado anuncie `enabled: false` y que `/api/v1/products` devuelva 404 en ese estado.

## Continuidad

La comprobación automatizada se hizo con cuentas y productos de ensayo. La revisión visual del usuario sigue pendiente. Esta entrega queda en local y el checkout se implementa en T-030. La gestión de pedidos se conecta en T-031.
