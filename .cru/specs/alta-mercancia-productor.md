# Alta de mercancía del productor

## Hallazgo

Hoy el acceso está en **Mi cuenta → Mis productos e inventario → Nuevo producto**, o en **Panel del productor → Productos e inventario → Nuevo producto**. El panel no ofrece una acción directa de alta. La lista muestra «Nuevo producto» a productores pendientes o aprobados. Si el estado restringe la edición, la explicación actual es genérica.

El formulario pide nombre, descripción, categoría, unidad, precio DOP, cantidad y al menos una imagen cargada correctamente. La API verifica la sesión, los permisos, las opciones activas y la propiedad de las imágenes. En la demo pública, la ruta del formulario respondió HTTP 200 y las consultas públicas devolvieron cuatro categorías y cuatro unidades. Son comprobaciones sin sesión: queda por reproducir el síntoma concreto con una cuenta de ensayo y distinguir entre botón ausente, fallo al subir la foto o fallo al guardar.

## Objetivo y reglas observables

- Mostrar **Añadir mercancía** como acción directa en el panel `/productor` para el productor pendiente o aprobado. Reutilizar `/productor/productos/nuevo` y conservar el acceso desde el inventario `/productor/productos`.
- Antes de rellenar el formulario, indicar que hace falta al menos una foto y si el producto quedará privado. Mantener D-005: un pendiente puede guardar y ver su mercancía en su inventario; el producto elegible aparece públicamente tras aprobar al productor. Un productor aprobado puede guardar productos elegibles para el catálogo al momento.
- Para estados rechazado o suspendido, mostrar el estado y explicar la restricción de edición. Las cuentas sin sesión y los demás roles siguen sujetos al control de acceso actual, incluso si abren la ruta directamente.
- Si falla la carga de categorías, unidades o fotos, indicar qué falló y cómo reintentar. Si falla la validación o el guardado, señalar el requisito o permiso que lo impide y conservar los campos y las imágenes que ya se cargaron mientras la sesión siga disponible. Si la sesión vence o el estado cambia, informar de la restricción y respetar la respuesta de la API.

El alcance es el alta de un producto en el prototipo. Se conservan la foto obligatoria, la moderación, la carga privada y los contratos de `POST /api/v1/producer/media` y `POST /api/v1/producer/products`. La confirmación del caso reportado forma parte de T-035.

## Verificación y dependencia

T-035 depende de T-010 y T-029. Reproducir con Firestore de ensayo desde el panel y comprobar una creación pendiente y otra aprobada con foto válida. Confirmar visibilidad privada antes de la aprobación y pública después. Comprobar la falta de foto, un fallo de carga recuperable, estados rechazado y suspendido y el acceso directo con otro rol o sin sesión. Revisar en móvil que la acción sea fácil de encontrar y que los mensajes indiquen cómo continuar.

Para retomar: `$real-use siguiente T-035`.
