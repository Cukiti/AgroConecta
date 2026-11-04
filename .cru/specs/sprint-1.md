# Especificación del Sprint 1 de AgroConecta

- Seguimiento: T-003, especificación; T-004, matriz y secuencia de trabajo.
- Implementaciones: B0 a B6 en T-006 a T-012. Sondeo/reconexión/foco y ensayo AX-02 local disponibles: máximos catálogo 2010 ms y detalle 1893 ms, diez cambios. Revisión visual completa del usuario, sin Cowork (D-011); no acredita producción ni compatibilidad general.
- Fecha: 2026-11-04, America/Santo_Domingo.
- Estado: especificación, matriz de verificación y secuencia de trabajo completadas documentalmente; P-01 a P-03 respondidas. Evidencia ejecutada por bloque en LOG.md; ensayos restantes siguen pendientes. El documento por sí mismo no autoriza implementación ni acredita validación formal del PO.
- Fuente: [documento v2.0](../../Documentación%20del%20Proyecto%20MarketPlace%20de%20Productores.docx), sección 4 (HU-01 a HU-09 y HU-21), secciones 3, 5 a 9 y anexo A; [acuerdos de T-002](../PROJECT.md) y D-003/D-004 en [DECISIONS.md](../DECISIONS.md).
- Convenciones: **acordado** corresponde a respuestas del usuario; **documentado** procede del Word; **propuesta técnica** es una solución del agente aún no implementada; **pendiente** no se considera aceptado. Los identificadores S1-xx agrupan reglas de esta especificación, no reemplazan HU ni crean otro backlog.

## 1. Objetivo y resultado observable

Preparar una web responsive donde un visitante explore productores aprobados, se registre como cliente o productor, inicie y recupere su sesión; el productor administre su perfil y productos; y un administrador gestione aprobación y moderación inicial. El catálogo debe mostrar precios, cantidades, unidades e imágenes coherentes con el estado del productor, del producto y del inventario.

Esta entrega es una especificación documental. El resultado funcional futuro se evaluará con los criterios originales y las precisiones aquí registradas. Ninguna HU se declara implementada o validada por redactarla.

## 2. Alcance y exclusiones

**Acordado:** web responsive, sin restricciones de stack, preparación del Sprint 1 completo del equipo y administración inicial de HU-21. Se conservan responsables KP (HU-01 a HU-05), AC (HU-06 a HU-09), JS (HU-21), así como los apoyos del backlog. Nombre de trabajo: AgroConecta; nombre público pendiente.

Incluye autenticación por rol, recuperación por correo, productores y catálogo públicos, detalle con selector de cantidad, publicación y administración de productos, perfil propio, inventario, aprobación/rechazo/suspensión de productores, listado administrativo de usuarios y ocultación de productos. Incluye como preparación los prototipos, diseño de datos e investigación del proveedor de pagos previstos en la fuente; no se crean servicios externos en esta tarea.

**HU-21 es parcial:** consulta administrativa de pedidos se retoma con HU-14/HU-15 en Sprint 2; moderación de reseñas, con HU-18 en Sprint 3. Conservar ambos criterios abiertos aunque se verifique la administración inicial. Una historia completa sigue requiriendo toda la DoD del documento.

Se excluyen búsqueda avanzada HU-10, carrito, checkout, pagos, reserva de stock de compra, pedidos, entregas, notificaciones generales, historial, mayoreo, reseñas, estadísticas y chat. El selector de cantidad de HU-06 no añade al carrito, reserva existencias ni simula una compra. No hay app nativa, offline, conversión monetaria o conversión entre unidades en este alcance.

## 3. Base real inspeccionada y puntos de integración

La tabla describe la base inspeccionada en T-003, con actualizaciones de T-006 en persistencia/contratos/HTTP. La base local previa apareció después de T-002; B0 se implementó posteriormente por petición expresa. No se deduce de ello la terminación de historias del producto.

| Ruta existente | Evidencia leída | Implicación para el futuro trabajo |
| --- | --- | --- |
| `README.md`, `package.json` | Workspaces npm (apps y packages), scripts de desarrollo, lint, typecheck, build y pruebas B0; Node 24 | Reutilizar los puntos de entrada; no inicializar otro proyecto paralelo. |
| `apps/web/package.json` | Next.js 16.4.5 y dependencias React | Adaptar interfaz en el frontend actual; no se modifican versiones al especificar. |
| `apps/web/AGENTS.md` | Exige leer las guías locales de Next antes de escribir código | Cumplir al implementar; esta sesión solo escribe Markdown de seguimiento. |
| `apps/web/app/page.tsx`, `layout.tsx`, `globals.css` | Ruta `/`, pantalla de desarrollo y llamada a `/health` | Todavía no es un catálogo. El destino de la pantalla técnica se decidirá al implementar la navegación. |
| `apps/api/src/main.ts`, `app.module.ts` | API NestJS con CORS local y validación JSON/filtro de errores configurados por B0 | Módulos de negocio y cookies/CSRF se integran en sus bloques; contratos no son autorización implementada. |
| `apps/api/src/health.controller.ts` | `GET /health`, consulta del marcador; 503 si falla la base | Único contrato API encontrado; conservar su función técnica. No acredita funcionalidades. |
| `apps/api/src/prisma.service.ts` | Cliente Prisma con adaptador PostgreSQL | Reutilizar la conexión; no hay repositorio de usuarios/productos. |
| `apps/api/prisma/schema.prisma` y migraciones | DevelopmentMarker conservado más diez entidades de negocio y migración B0 nueva; Prisma 7.10.1 | Migración probada en PostgreSQL temporal, sin aplicar a datos locales. CHECK SQL personalizados se conservan en futuras migraciones. |
| `scripts/database.mjs`, `.vscode/` | Base y depuración local descritas en README | Se conservan; no se inicia base de datos ni depuración aquí. |

El README declara web en `127.0.0.1:3000`, API en `127.0.0.1:3001` y PostgreSQL local en puerto 5433. Son configuración de desarrollo, no despliegue de pruebas o producción. No se inspeccionan secretos ni se necesita acceder a datos locales para esta especificación. No se ha encontrado repositorio Git.

## 4. Decisiones de producto acordadas

Respuestas explícitas del usuario el 2026-11-04; decisiones D-005 a D-007 en DECISIONS.md.

| ID | Decisión | Opción elegida por el usuario | Consecuencia observable |
| --- | --- | --- | --- |
| P-01 | Permisos de un productor pendiente de aprobación | «Preparar perfil y productos privados; publicar al aprobarse (recomendado)» | Puede guardar perfil y productos privados; tras aprobación, los productos preparados válidos se muestran públicamente si no están ocultos ni dados de baja. |
| P-02 | Alcance de «tiempo real» de HU-05 | «Actualización automática de catálogos abiertos, objetivo máximo 5 segundos (recomendado)» | Catálogo y detalle abiertos se actualizan sin recarga manual, con objetivo máximo de cinco segundos desde el cambio confirmado. |
| P-03 | Moneda y precisión del inventario | «DOP; cantidades decimales por peso y enteras por unidad (recomendado)» | Todos los precios se expresan en DOP; unidades por peso admiten fracciones; docena, saco y otras unidades de venta se cuentan enteras. |

Estos tres acuerdos se aplican en las secciones siguientes. No implican aceptación automática de todos los detalles técnicos propuestos. Proveedores, PO, fechas, estimaciones y prototipos siguen pendientes; no se les inventa un valor.

## 5. Roles, propiedad y visibilidad

**Documentado:** registro público para cliente o productor. Administrador solo accede mediante un rol validado en servidor. Un productor no modifica recursos de otro.

**Propuesta técnica:** una cuenta tiene un único rol inicial (`client`, `producer` o `admin`); no hay cambio de rol o cuenta multirrol en Sprint 1. Administradores se provisionan por un procedimiento interno posterior, nunca por un campo aceptado del registro público. Los campos `role`, `ownerId`, `approvalStatus`, moderación y hashes no se aceptan en actualizaciones genéricas de perfil/producto.

| Operación | Visitante | Cliente | Productor propio | Administrador |
| --- | --- | --- | --- | --- |
| Ver productores/catálogos/productos públicos | Sí | Sí | Sí | Sí |
| Registrarse / iniciar / solicitar recuperación | Sí, con límites de uso | Cerrar sesión antes de registrar otra cuenta | Igual | Igual |
| Leer o actualizar perfil privado del productor | No | No | Sí, con restricciones según estado | Lectura para revisión; no edición suplantando al dueño |
| Crear/editar/eliminar productos propios | No | No | Aprobado activo: sí; pendiente: sí, privados (P-01); rechazado o suspendido: propuesta de solo lectura | No suplantar al productor; sí moderar |
| Aprobar/rechazar/suspender; listar usuarios | No | No | No | Sí |
| Ocultar productos | No | No | Puede dar de baja los propios; no cambia moderación | Sí, con motivo |

Propuesta de estados de productor: `pending → approved` o `pending → rejected`; `approved → suspended`; reactivación `suspended → approved` solo por administrador y con motivo registrado. Rechazo no permite resubmisión automática en este sprint; una reconsideración futura queda pendiente de alcance. La cuenta conserva acceso restringido para ver su estado y cerrar sesión. Las restricciones se comprueban en cada petición, incluso con sesión emitida antes de una suspensión.

Un productor público requiere usuario activo y estado `approved`. Un producto público requiere además que no esté dado de baja ni oculto, y que esté preparado con campos obligatorios válidos. Según P-01, un productor pendiente puede preparar su perfil y productos privados; cuando se aprueba, los productos preparados válidos pasan a mostrarse sin un segundo trámite de aprobación por producto. Esto no recupera bajas lógicas ni revierte ocultaciones de moderación. Agotado no equivale a oculto: permanece visible con disponibilidad cero. Los productos de productores pendientes/rechazados/suspendidos no aparecen ni en listados ni por URL directa. El propietario puede ver sus recursos privados por rutas de gestión.

Ocultar un producto administrativamente es independiente de su baja por el productor. Editarlo no lo vuelve a mostrar. Propuesta: permitir al administrador revertir su ocultación con motivo, sin reactivar bajas lógicas; si esa reversión no se incluye al implementar, documentar el procedimiento de corrección antes de moderar contenido real.

## 6. Flujos y reglas observables por historia

### S1-01 · HU-01 · Registro

1. El visitante selecciona cliente o productor e introduce nombre, correo y contraseña. Para productor se solicitan nombre del negocio/finca y ubicación.
2. UI y API validan campos; el servidor normaliza el correo para unicidad sin transformar la contraseña. El registro no puede solicitar rol admin ni estado aprobado.
3. Se crea usuario y, si corresponde, perfil productor pendiente en una única transacción. Un error no deja un usuario sin su perfil obligatorio.
4. Correo duplicado, incluso con dos peticiones simultáneas, no genera dos cuentas; se informa que no puede registrarse con ese correo y se ofrece iniciar sesión/recuperación, sin revelar datos ajenos.
5. Tras éxito se muestra confirmación y acceso al inicio de sesión. No exigir verificación de correo como condición nueva de acceso: no está en los criterios originales. La recuperación sí necesita un correo utilizable.

Aceptación: elección de rol, persistencia, unicidad, confirmación, posibilidad de login y campos adicionales del productor. No quedan registros parciales en fallos.

### S1-02 · HU-02 · Inicio, sesión y cierre

Correo y contraseña válidos permiten entrar y mostrar navegación por rol. Un productor pendiente ve su estado; no accede por ello a publicación pública. Credenciales inválidas muestran un mensaje de acceso fallido sin identificar si existe el correo. Logout revoca la sesión; rutas protegidas vuelven a exigir autenticación.

**Propuestas técnicas configurables:** contraseña de 15 a 128 caracteres, admitiendo espacios y pegado, sin truncar ni exigir patrones artificiales; hash Argon2id. Cinco fallos por cuenta en una ventana de 15 minutos activan bloqueo temporal de 15 minutos; limitar también por origen y evitar contadores globales por todos los usuarios. Ajustar contra abuso y validar los parámetros en T-004. No son cifras establecidas por el Word.

Propuesta de sesión opaca en servidor, con token aleatorio almacenado como hash y cookie HttpOnly; Secure en HTTPS y SameSite adecuado al despliegue. Expira por 30 minutos de inactividad real de usuario y máximo absoluto de ocho horas; peticiones de actualización automática no prolongan la inactividad. Rotar identificador al iniciar sesión; revocar al cerrar o cambiar contraseña. No almacenar credenciales o tokens de sesión en localStorage. Proteger mutaciones contra CSRF y permitir solo orígenes explícitos. El CORS actual todavía no implementa esta estrategia.

Errores: 401 sin sesión o expirada, 403 por permiso/estado, 429 por limitación temporal; informar cuándo reintentar sin filtrar información sensible. Conservar datos no sensibles del formulario al fallar; no enviar contraseñas o tokens a logs.

### S1-03 · HU-03 · Recuperación

1. Desde «¿Olvidó su contraseña?» se solicita correo. Responder de forma equivalente exista o no la cuenta; limitar solicitudes.
2. Propuesta: enlace de un solo uso con token aleatorio cuyo hash se guarda, duración de 15 minutos y URL construida desde origen configurado. Una solicitud nueva invalida enlaces anteriores; no bloquear el login legítimo por solicitar recuperación.
3. El usuario introduce y confirma una contraseña conforme a la misma política. Validar token, vencimiento y uso previo atómicamente con el cambio de hash.
4. Al completar, invalidar sesiones y tokens de recuperación de esa cuenta; confirmar el cambio y dirigir a login sin iniciar sesión automáticamente.
5. Enlace vencido, inválido o usado muestra una explicación común y permite pedir otro. Un fallo al enviar correo no simula entrega exitosa como evidencia; registrar el fallo operativo sin revelar la cuenta y permitir reintento controlado.

Proveedor de producción pendiente. T-008 define SMTP configurable con Nodemailer y buzón real de loopback en RAM (`npm run mail:inbox`); los ensayos verifican recepción SMTP sin envíos externos. Cola secuencial en memoria, sin garantía durable ni reintentos automáticos, con límites por operación/IP y correo; 202 acepta procesamiento, no entrega. Token de 256 bits representado como 64 hex minúsculas, enlace en fragmento y origen WEB_ORIGIN. Nuevos enlaces revocan anteriores al despacharse; producción/multiinstancia requiere operación/cola acordada. No se sustituye la revisión visual ni la DoD del equipo por esos ensayos.

### S1-04 · HU-04 · Listado público

Mostrar productores activos y aprobados con negocio/nombre público, ubicación y foto opcional; usar imagen de sustitución accesible si falta. La tarjeta conduce al perfil. Presentar estados de carga, listado vacío y error con reintento; no presentar un fallo de red como «no hay productores». Diseñar desde 360 px y permitir teclado.

La API aplica el filtro de aprobación; ocultarlo solo en frontend no cumple. Propuesta: listado paginado (20 por página, máximo 100), orden estable por nombre e ID, sin búsqueda avanzada ni filtros de HU-10. No exponer correo de login, datos de sesión ni información administrativa.

### S1-05 · HU-05 · Perfil público y catálogo

Mostrar nombre de negocio, descripción, ubicación y contacto definido como público, foto de perfil y productos asociados visibles. Cada producto tiene nombre, descripción, precio, disponibilidad e imagen; agotados identificados, sin desaparecer por tener cantidad cero. Hay enlaces al detalle. Catálogo vacío se diferencia de error o productor no visible.

Inventario mostrado procede de la API y cambia con las actualizaciones guardadas. Según P-02, catálogo y detalle abiertos se actualizan automáticamente, con objetivo máximo de cinco segundos desde la confirmación del cambio en servidor. Refrescar también la visibilidad para que una suspensión/ocultación deje de mostrar datos públicos. Propuesta de medición para T-004: dos sesiones conectadas, pestaña visible, reloj de referencia desde la escritura confirmada hasta el cambio visible en la segunda sesión; incluir caché, latencia e intervalo del mecanismo, no solo la duración de una petición. El objetivo no se acredita sin medirlo. Tras reconectar o volver a una pestaña, revalidar antes de presentar stock como actual. No sustituir números por valores ficticios cuando se pierda conexión: indicar que la vista puede estar desactualizada y ofrecer reintento.

### S1-06 · HU-06 · Detalle y selección de cantidad

Mostrar nombre, descripción, precio, fotografías, cantidad disponible, unidad y nombre del productor con enlace a su perfil. Categoría/unidad deben estar disponibles en el detalle. Un producto invisible por estado del productor, baja u ocultación no es accesible públicamente aunque se conozca el ID.

Cantidad seleccionada debe ser positiva, conforme a la precisión de la unidad y menor o igual al stock actual. Según P-03, libra/quintal u otras unidades por peso admiten decimales; docena, saco u otras unidades de venta admiten solo enteros. No convertir unidades: «un saco» se vende por saco, aunque su contenido tenga peso. Con stock cero deshabilitar la selección y señalar agotado. Si el stock baja por debajo de la selección, avisar y exigir corregirla, sin sustituirla silenciosamente por una cantidad elegida por el sistema. Esta selección es local a la vista: no genera reserva, pedido, persistencia de carrito o acción «comprar» ficticia.

### S1-07 · HU-07 · Preparación y publicación de productos

Formulario con nombre, descripción, precio, cantidad, categoría, unidad e imágenes. Precio estrictamente positivo en DOP; inventario no negativo, con decimales para peso y enteros para unidades de venta (P-03). Mostrar precio junto a moneda y unidad, por ejemplo «DOP 45.00 / libra», para evitar precios ambiguos. La API rechaza otra moneda y cantidades fraccionarias en unidades enteras. Una unidad y categoría deben ser válidas en el servidor; no aceptar códigos inexistentes ni confiar en opciones del navegador.

Según P-01, un productor pendiente prepara productos privados: guardar confirma «guardado privado, pendiente de aprobación del productor». El aprobado activo puede publicarlos; al guardar se confirma el resultado y se muestra en su catálogo cuando se cumplan las condiciones de visibilidad. La aprobación del productor habilita públicamente sus productos preparados válidos, salvo ocultaciones o bajas previas. No considerar una preparación privada como publicación pública completada. Validar ownership desde la sesión, no desde un ID de productor enviado por el formulario.

**Propuesta técnica de imágenes:** al menos una imagen para publicación y de una a cinco por producto, JPG/PNG/WebP, hasta 5 MiB por archivo; detectar contenido real, decodificar y generar derivados, limitar dimensiones/píxeles, retirar metadatos y asignar nombres opacos. Foto de perfil opcional, mismas validaciones. Los archivos de productos privados o moderados no deben quedar disponibles por una URL pública permanente; la entrega verifica visibilidad. Un archivo inválido o carga fallida conserva campos no sensibles y permite reintentar sin crear producto publicado incompleto. Nunca aceptar HTML/SVG ejecutable por la ruta de imágenes. Proveedor y cuotas de almacenamiento pendientes.

Los límites y obligatoriedad de imagen se concretan técnicamente en B4, sin atribuir aprobación adicional del usuario. En T-010 el usuario eligió expresamente el catálogo recomendado (D-014): Frutas, Vegetales, Granos y Tubérculos; Libra/Quintal por peso y Docena/Saco enteros, sin conversiones. Catálogo inicial aditivo por CLI y preparación F5, sin sobrescribir opciones existentes ni crear productos/usuarios.

### S1-08 · HU-08 · Perfil del productor

El propietario autenticado consulta su perfil editable y cambia nombre del negocio/finca, descripción, ubicación, contacto y foto. Nombre de negocio y ubicación obligatorios; propuesta de contacto público explícito para no publicar por defecto el correo de login. Validar formatos y comunicar qué información será pública antes de guardar. Los cambios confirmados se reflejan en el perfil público si el productor está aprobado; un perfil privado sigue privado. Confirmar guardado y preservar la edición ante errores recuperables.

No se puede editar perfil ajeno cambiando la URL o el cuerpo de la petición. Campos de aprobación/rol no son editables por el propietario. Propuesta: cambiar datos descriptivos no revoca aprobación ni desbloquea una suspensión; un proceso de nueva revisión requeriría una decisión de alcance posterior.

### S1-09 · HU-09 · Administración de productos e inventario

Listar todos los productos propios, distinguiendo visibles, agotados, privados según P-01, ocultos por moderación y dados de baja. Editar nombre, descripción, precio e imágenes y actualizar cantidades. Preservar categoría/unidad; propuesta: no cambiar unidad con inventario existente para evitar reinterpretar cantidades; si se necesita, especificar una operación explícita posterior.

Inventario admite cero y rechaza negativos o precisión no permitida. Al llegar a cero se señala agotado en listado y detalle. Confirmar baja lógica antes de ejecutarla; conservar producto y referencias, quitarlo de lecturas públicas y bloquear nuevas ediciones comerciales. No se incluye restauración por el productor en este sprint. El segundo intento de baja es inocuo, no borra físicamente ni altera inventario nuevamente.

Propuesta: actualización de producto con versión optimista (`version`): dos ediciones sobre la misma versión no sobrescriben silenciosamente; la segunda recibe conflicto y puede recargar. Cambiar cantidad y versión en una única transacción. Esta medida no es todavía reserva de compra ni garantía contra sobreventa futura. Los cambios guardados se propagan según P-02.

### S1-21 · HU-21 parcial · Administración inicial

El administrador lista usuarios y revisa el perfil de productores. Para cada productor pendiente puede aprobarlo o rechazarlo; para aprobado puede suspenderlo. Mostrar estado vigente, pedir confirmación y registrar actor, fecha, transición y motivo de rechazo/suspensión. Evitar transiciones incompatibles o dos aprobaciones contradictorias por concurrencia.

Aprobar habilita su presencia pública y la de productos listos conforme a P-01; rechazar o suspender excluye productor y sus productos, incluso por enlace directo. Una sesión previa no permite saltarse las restricciones. Ocultar producto por moderación requiere motivo y conserva ownership/inventario; no equivale a eliminarlo. Usuario cliente o productor intentando endpoints de administración recibe denegación.

Usuarios listados muestran solo datos necesarios para revisión: identidad, correo, rol, estado y fechas; nunca contraseñas, hashes, sesiones o tokens. No hay alta pública de administradores, consulta de pedidos ni moderación de reseñas en esta parte del sprint.

## 7. Modelo de datos propuesto

Se trata de diseño para nuevas migraciones, no del contenido actual de schema.prisma. No borrar ni sustituir `DevelopmentMarker` o migraciones existentes para introducir el dominio. T-005 concreta campos, relaciones e invariantes en [B0](b0-datos-contratos.md); ese detalle afina esta propuesta sin modificar acuerdos de producto.

| Entidad | Datos esenciales propuestos | Relaciones e integridad |
| --- | --- | --- |
| User | ID opaco, nombre, correo normalizado único, passwordHash, rol, active, fechas, contadores de acceso | Un productor tiene un ProducerProfile. Registro de cuenta/perfil atómico; unicidad en base además de validación UI. |
| ProducerProfile | userId único, negocio, descripción, ubicación, contacto público, foto, approvalStatus, version, fechas | Dueño inmutable. Estado de aprobación independiente del texto del perfil; revisar concurrencia con moderación. |
| Product | ID, producerId, nombre, descripción, precio decimal, currency, stock decimal, categoría, unidad/escala, hiddenAt/reason, deletedAt, version, fechas | Precio > 0, stock >= 0, referencias válidas; currency siempre DOP. Bajas y moderación separadas; preparación privada según P-01 y precisión según unidad conforme a P-03. B0 concreta referencias por código estable y visibilidad calculada, sin lifecycle duplicado. |
| Category / Unit | ID/código estable, etiqueta, activo; Unit incluye precisión permitida | Ejemplos de unidades no implican conversiones. Retirar una opción del alta no rompe productos históricos. |
| MediaAsset / ProductImage | ID opaco, ownerId, tipo, storageKey, metadatos técnicos, orden, producto/perfil asociado | No aceptar asociaciones de archivos ajenos. Privacidad de originales y derivados ligada al recurso; limpiar huérfanos sin borrar archivos usados. |
| Session | tokenHash, userId, createdAt, lastUserActivityAt, absoluteExpiresAt, revokedAt | Token no recuperable desde la base; la API vuelve a comprobar permisos vigentes. |
| PasswordReset | tokenHash único, userId, expiresAt, usedAt | Consumo de un solo uso, expiración y cambio de contraseña atómicos. |
| ModerationEvent | adminId, tipo/ID del recurso, estado previo/nuevo, motivo, fecha | Conservar trazabilidad de aprobación, rechazo, suspensión, ocultación y reversión; acceso administrativo. |

Propuesta de representación de precio/inventario: decimales exactos, intercambiados como cadenas en JSON; sin cálculos monetarios con coma flotante binaria. Propuesta de límites de almacenamiento: precio decimal(12,2), stock decimal(14,3), con límites explícitos antes de persistir. No redondear silenciosamente entradas fuera de la precisión; devolver error de campo. P-03 acuerda fracciones para peso e inventario entero para unidades de venta; una escala máxima de tres decimales para peso sigue siendo propuesta técnica, no una precisión numérica elegida expresamente por el usuario. Validar según Unit, incluido el selector en UI. DOP es la única moneda acordada. Fechas guardadas como instantes UTC, presentadas con zona explícita; el acuerdo monetario no define por sí mismo zonas de entrega, impuestos o reglas fiscales.

No se crean tablas de pagos/pedidos/reseñas anticipadamente. Preservar IDs y bajas lógicas para permitir relaciones futuras. Propuesta de índices: correo único, perfil por usuario único, producto por productor/estado, sesión por tokenHash/usuario y reset por tokenHash/expiración.

## 8. Navegación propuesta y contratos API

**Estado T-012:** páginas de identidad/gestión y públicas existentes; API mantiene 28 operaciones B0 con filtros/media controlada. B6 actualiza vistas públicas automáticamente, sin renovar sesiones; pausas/error/revalidación visibles y selección conservada. [Ensayo AX-02](../evidence/b6-realtime.md) acredita diez cambios locales bajo cinco segundos en catálogo/detalle, no producción ni todos los dispositivos. El [contrato de B0](b0-datos-contratos.md) precisa comportamiento; planificación/matriz no acreditan historias/DoD completas.

| Vista futura | Ruta web propuesta | Función |
| --- | --- | --- |
| Inicio / productores | `/` y `/productores` | Navegación, listado aprobado; no confundir con la pantalla técnica actual. |
| Perfil y catálogo | `/productores/[id]` | Información pública y catálogo paginado. |
| Producto | `/productos/[id]` | Detalle, imágenes, unidad y selector. |
| Acceso | `/registro`, `/iniciar-sesion`, `/recuperar-contrasena`, `/restablecer-contrasena` | Registro por rol, login, solicitud y enlace temporal. |
| Gestión del productor | `/productor/perfil`, `/productor/productos`, `/productor/productos/nuevo`, `/productor/productos/[id]/editar` | Perfil propio, estado y gestión; restricciones según aprobación. |
| Administración | `/admin/usuarios`, `/admin/productores`, `/admin/productores/[id]`, `/admin/productos` | Usuarios, revisión/aprobación, suspensión y ocultación. |

| Contrato propuesto | Acceso | Datos y resultado observable |
| --- | --- | --- |
| `POST /api/v1/auth/register` | Público limitado | role cliente/productor, nombre, correo, password y datos obligatorios del productor; devuelve ID/rol y confirmación, nunca hash. |
| `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` | Según operación | Credenciales solo en login; sesión por cookie; me devuelve identidad/rol y estado necesarios para navegación. |
| `POST /api/v1/auth/password-reset/request`, `POST /api/v1/auth/password-reset/confirm` | Público limitado | Request: correo; confirm: token y nueva contraseña. Token nunca en respuesta pública o logs. |
| `GET /api/v1/producers`, `GET /api/v1/producers/:id`, `GET /api/v1/producers/:id/products` | Público filtrado | Respuestas mínimas, paginación y visibilidad aplicadas en servidor. |
| `GET /api/v1/products/:id`, `GET /api/v1/categories`, `GET /api/v1/units` | Público | Detalle visible y opciones válidas. No exponer listados privados mediante filtros manipulados. |
| `GET/PATCH /api/v1/producer/profile` | Productor propio | Sesión determina dueño; PATCH solo campos de negocio admitidos y versión. |
| `GET/POST /api/v1/producer/products`, `GET/PATCH/DELETE /api/v1/producer/products/:id` | Productor propio y estado permitido | Alta/edición/baja lógica; PATCH lleva version y campos permitidos. DELETE requiere confirmación en UI y control de versión. |
| `POST /api/v1/producer/media` | Productor permitido | Archivo validado, uso declarado y referencia opaca asociable solo por su dueño. Entrega de imágenes sujeta a visibilidad. |
| `GET /api/v1/admin/users`, `GET /api/v1/admin/producers`, `GET /api/v1/admin/producers/:id`, `GET /api/v1/admin/products` | Admin | Listados/revisión; filtros de estado y paginación operativos, no HU-10. |
| `PATCH /api/v1/admin/producers/:id/status`, `PATCH /api/v1/admin/products/:id/visibility` | Admin | Estado deseado, version y motivo; transición atómica con evento de moderación. |

Propuesta de respuesta de error: `code`, `message`, `fieldErrors` opcional y `requestId`; no stack traces. 400 por campos inválidos, 401 sin sesión, 403 por rol/estado, 404 para recurso inexistente o público invisible, 409 por conflicto/duplicado, 413 por archivo demasiado grande, 415 por formato no permitido, 429 por límite de uso y 503 por dependencia no disponible. APIs de gestión no deben filtrar datos ajenos al devolver errores; mantener una política uniforme para IDs ajenos.

Las mutaciones no aceptan campos extra de privilegio. Propuestas de listado: page/pageSize limitados y orden estable; devolver items y metadatos sin exponer borrados en API pública. Las invalidaciones de caché/actualización automática deben garantizar la visibilidad acordada en P-02; el mecanismo concreto se elegirá al implementar (por ejemplo, sondeo acotado o eventos). No publicar correos privados ni tokens en eventos.

## 9. Casos límite a conservar en verificación

- Registro simultáneo con el mismo correo: una cuenta; fallo transaccional no deja perfil incompleto. Mayúsculas/espacios de correo siguen una normalización consistente.
- Sesión caducada durante edición: no guardar, explicar y volver al login; no exponer perfil privado al restaurar navegación. Logout y reset invalidan sesiones anteriores.
- Recuperación inválida, vencida, ya consumida o consumida concurrentemente: no cambia contraseña y permite nueva solicitud; nunca dos cambios con el mismo token.
- Visitante/cliente/productor usando una URL administrativa, o productor editando ID ajeno: denegar en API. Un campo role/adminStatus inyectado no cambia privilegios.
- Productor pendiente/rechazado/suspendido mediante enlace directo o sesión antigua: no publica ni aparece en API pública. Sus archivos privados no quedan expuestos al ocultar solo las tarjetas.
- Inventario cero, negativo, precisión excesiva, valor vacío/no numérico o superior al límite: agotado válido para cero; rechazo sin redondeo o coerción silenciosa en los demás casos.
- Dos cambios concurrentes de stock o moderación: conflicto explícito sin perder el cambio ya confirmado. No reaparecen recursos ocultos al editar su descripción.
- Foto ausente de productor: sustitución accesible; imagen inválida/carga interrumpida de producto: error recuperable sin publicación incompleta. No adjuntar media de otro productor.
- Catálogo vacío, error de API, pérdida y recuperación de conexión: estados distintos; no mostrar valores de stock antiguos como confirmados. Selección superior al stock tras actualización: aviso y corrección.
- Baja lógica repetida: no borrar físicamente; URL pública deja de servir el recurso, mientras gestión conserva su estado y los datos necesarios para historial futuro.

## 10. Verificación prevista y límites de esta entrega

Revisión documental de T-003: contrastar S1-01 a S1-09 y S1-21 con cada criterio de las HU originales; comprobar propiedad, estados, errores, rutas reales frente a propuestas, ausencia de módulos aplazados y preguntas sin aceptación implícita. T-004 amplía esta base con la matriz y secuencia de las secciones 12 a 16. Las secciones de esta especificación son trazabilidad documental, no casos de prueba ejecutados.

Comprobaciones reales: typecheck, build, lint y scripts de tests B0, ejecutados correctamente en T-006. Estas pruebas verifican fundamento de contratos/HTTP/persistencia, no permisos de endpoints futuros, correo o experiencia visual. Las ediciones documentales anteriores no ejecutaron servicios ni migraciones; T-006 sí generó cliente y aplicó las migraciones exclusivamente en clúster de pruebas aislado.

Para el producto futuro: probar API con roles y propietarios diferentes y sesiones revocadas; correo en entorno de pruebas; cargas de imagen y recursos privados; flujo móvil/escritorio con teclado y estados de error; coherencia de inventario en dos vistas abiertas según P-02. La revisión visual exige ejecutar e inspeccionar la UI funcional, no aprobarla por compilación.

Conservar RNF propuestos: desde 360 px, tareas principales en hasta cinco pasos, catálogo en hasta tres segundos con 4G, últimas dos versiones de Chrome/Firefox/Edge/Safari, validaciones/permisos en servidor, transacciones, baja lógica y referencia WCAG 2.1 AA. Son metas pendientes de validación formal, no resultados de esta sesión. El 99 % de disponibilidad mensual necesita medición en producción; no se acredita con un chequeo local.

La DoD original exige criterios validados por el PO, revisión de otro integrante, PR a develop, móvil/escritorio y al menos dos navegadores, validaciones de servidor, sin regresiones, entorno de pruebas y documentación. Continúa íntegra; PO, repositorio remoto y entorno de pruebas pendientes. La cobertura parcial de HU-21 se registra sin declarar completada la historia.

## 11. Dependencias y continuidad

1. T-003 completó esta especificación y registró las respuestas explícitas a P-01/P-02/P-03. Preserva el backlog y los responsables del documento original; no equivale a completar funcionalidades.
2. T-004 completó la matriz/secuencia; T-005 concretó B0; T-006 y T-007 implementaron B0 y B1. B2 a B8 sin iniciar. La revisión visual corresponde al usuario, sin Cowork; ensayos automáticos no equivalen a DoD de las historias.
3. Para una implementación posterior autorizada: datos y contratos compartidos → autenticación/rol → perfil y aprobación de productores → gestión de productos/inventario → catálogo/detalle público y actualización → calidad/DoD. Se pueden diseñar pantallas en paralelo sin omitir integración de aprobación y permisos. No se crean IDs de tareas de implementación hasta que se acuerde ese trabajo.

Pendientes externos: prototipos reales y diagrama (la sección 9 del Word solo contiene marcadores), categorías y unidades iniciales, ubicación/contacto público, proveedores de correo/imágenes, identidad del PO, estimaciones/fechas y alcance de la reconsideración de productores rechazados. Los detalles técnicos anteriores son propuestas para hacer revisable el diseño, no evidencia de implementación.

Referencias técnicas consultadas para orientar las propuestas, 2026-11-04: [OWASP autenticación](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [recuperación](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [sesiones](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) y [carga de archivos](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Los valores numéricos de límites, plazos y campos son propuestas de esta especificación, no citas de requisitos del Word ni obligaciones atribuidas a esas guías.

## 12. Matriz de criterios de aceptación originales

Los IDs `HU-xx.Cnn` numeran los criterios en el orden de la sección 4 del Word v2.0; son localizadores para esta matriz, no nuevos requisitos ni tareas. Hay 69 criterios fuente: siete en HU-01, siete en HU-02, siete en HU-03, cinco en HU-04, seis en HU-05, ocho en HU-06, ocho en HU-07, siete en HU-08, ocho en HU-09 y seis en HU-21. C04 y C05 de HU-21 se conservan completos, con su parte de Sprint 1 y su parte aplazada señaladas en la misma fila.

**Matriz de aceptación del producto:** conserva evidencia esperada, no una aprobación global. T-007 aporta ensayos automatizados a HU-01/HU-02 y casos transversales, detallados en LOG.md y scripts/test-auth.mjs; visual/compatibilidad/PO y demás historias permanecen pendientes. No marcar una fila completa por cobertura parcial de métodos. El usuario realizará las revisiones visuales; el agente no continúa Cowork.

Métodos: **I** = integración API/base real de pruebas, con suites B0 a B6 disponibles; **E** = flujo en navegador, manual reproducible o automatización identificada (B6 dispone Edge sin interfaz); **V** = inspección visual/interacción, a cargo del usuario por D-011, no acreditada por estos tests; **M** = medición temporal registrada. [AX-02 B6](../evidence/b6-realtime.md) combina I/E/M para su ensayo local; no implica ejecutar o aprobar toda la matriz. Aceptación del **PO** y revisión por **otro integrante** se registran aparte en sección 14.

Propuesta de datos de prueba: cliente C1; productores A1 aprobado, A2 aprobado ajeno, P1 pendiente, R1 rechazado y S1 suspendido; administrador ADM. Para cada productor, productos visibles, agotados, privados cuando corresponda, ocultos y dados de baja. Usuarios y archivos sintéticos; ninguna credencial real en capturas o registros. Aislar base, buzón y almacenamiento de pruebas de los datos de `.local/` y producción; diseñar esa preparación antes de ejecutar casos destructivos. Los códigos de error y límites técnicos de la sección 8 siguen siendo propuestas, no contratos ya implementados.

### HU-01 · Registro · KP

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-01.C01 | Elegir cliente/productor; el servidor rechaza admin y roles ajenos al registro público. | E + I | Capturas de ambas variantes y respuestas de registro permitido/denegado con rol persistido. |
| HU-01.C02 | Enviar nombre/correo/contraseña válidos; omitir cada obligatorio o usar formato inválido. | E + I | Errores por campo y ausencia de cuenta cuando hay error; petición de éxito sin registrar la contraseña. |
| HU-01.C03 | Repetir correo normalizado y lanzar dos registros concurrentes con el mismo correo. | I | Un único usuario; rechazo reproducible del duplicado; consulta de conteo sin exponer datos sensibles. |
| HU-01.C04 | Completar registro y observar confirmación; simular fallo y comprobar que no se confirma éxito. | E + V | Capturas de éxito/error, correlacionadas con el resultado de la API. |
| HU-01.C05 | Consultar el usuario creado y el perfil obligatorio; forzar fallo de creación del perfil. | I | Persistencia válida y rollback del conjunto al fallar, sin usuarios huérfanos ni hash en respuesta. |
| HU-01.C06 | Tras registrar cliente y productor pendiente, iniciar sesión con sus credenciales. | E + I | Sesiones válidas y navegación adecuada; productor pendiente sin visibilidad pública. |
| HU-01.C07 | Seleccionar productor y exigir nombre de negocio/finca y ubicación; cliente no requiere esos campos. | E + I | Validaciones de las dos variantes y datos del perfil guardado. |

### HU-02 · Inicio de sesión · KP

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-02.C01 | Omitir correo o contraseña y completar ambos para enviar. | E + I | Formulario accesible y rechazos de campos faltantes. |
| HU-02.C02 | Comparar acceso con contraseña correcta, incorrecta y correo inexistente. | I | Solo credenciales válidas emiten sesión; fallos sin revelar si la cuenta existe. |
| HU-02.C03 | Entrar y navegar a una ruta protegida tras login correcto; repetir sin sesión. | E + I | Acceso autenticado y denegación no autenticada. |
| HU-02.C04 | Introducir datos erróneos y recuperar el formulario sin perder campos no sensibles. | E + V | Mensaje de error legible y posibilidad real de reintento. |
| HU-02.C05 | Comparar cliente, productor y admin; invocar API de otro rol aunque no aparezca el enlace. | E + I | Navegación por rol y denegaciones en servidor; ocultar botones por sí solo no cuenta. |
| HU-02.C06 | Mantener sesión con actividad, cerrarla y expirar por inactividad; intentar reutilizar cookie revocada. | I + E | Cronología y denegación posterior; sondeo del catálogo no mantiene viva una sesión inactiva. |
| HU-02.C07 | Alcanzar límite de fallos configurado y probar durante/después del bloqueo; comprobar otra cuenta legítima. | I | Límite/ventana documentados, bloqueo temporal y recuperación; sin bloqueo global de todos los usuarios. |

### HU-03 · Recuperación · KP

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-03.C01 | Abrir «¿Olvidó su contraseña?» desde login con ratón y teclado. | E + V | Navegación y foco visibles hacia solicitud de recuperación. |
| HU-03.C02 | Solicitar recuperación con correo registrado/no registrado e inválido. | E + I | Solicitud válida con respuesta pública equivalente; errores de formato claros. |
| HU-03.C03 | Solicitar y recibir enlace/código en buzón del entorno de pruebas; simular caída de correo. | E + I | Recepción y entrega correlacionadas; fallo operativo registrado sin simular recepción ni filtrar cuentas. |
| HU-03.C04 | Establecer contraseña nueva y entrar; intentar luego con la anterior. | E + I | Nueva contraseña funciona; anterior y sesiones previas quedan invalidadas; token no se reutiliza. |
| HU-03.C05 | Completar cambio y revisar confirmación y enlace para volver a login. | E + V | Confirmación posterior a persistir, sin iniciar sesión automáticamente. |
| HU-03.C06 | Probar límites de la política definida y contraseñas que no la cumplen. | I + E | Misma política que en registro; rechazo antes de modificar el hash y UI consistente. |
| HU-03.C07 | Usar enlace válido, vencido, usado y dos consumos simultáneos. | I + E | Solo un consumo válido; fecha de expiración y error recuperable con nueva solicitud. |

### HU-04 · Productores públicos · KP

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-04.C01 | Consultar listado con datos y sin productores visibles; diferenciar vacío de error. | I + E | Lista/paginación coherentes y estados vacío/error distintos. |
| HU-04.C02 | Comparar tarjeta con nombre, ubicación y foto; repetir sin foto. | E + V | Datos correctos y sustitución accesible; sin correo privado de login. |
| HU-04.C03 | Revisar listado a 360 px, tablet y escritorio en navegadores acordados. | V | Capturas con resolución/navegador y navegación sin recortes ni desbordamiento horizontal. |
| HU-04.C04 | Seleccionar tarjeta y navegar al perfil correcto. | E | ID y contenido coincidentes; regreso al listado operativo. |
| HU-04.C05 | Consultar listado/API y URL directa de A1, P1, R1, S1 y usuario inactivo. | I + E | Solo activo/aprobado visible; datos privados ausentes de respuesta, no solo de pantalla. |

### HU-05 · Perfil y catálogo públicos · KP

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-05.C01 | Comparar perfil público con negocio, descripción, ubicación, foto/contacto públicos guardados. | E + I | Campos públicos completos sin información de autenticación o administración. |
| HU-05.C02 | Abrir catálogo de A1 con productos de A1 y A2 en la base. | I + E | Solo productos asociados visibles de A1; paginación no mezcla productores. |
| HU-05.C03 | Revisar cada tarjeta: nombre, descripción, precio DOP, disponibilidad e imagen. | E + V | Capturas y respuesta de API concordantes, unidades/precio sin ambigüedad. |
| HU-05.C04 | Abrir desde catálogo los detalles de sus productos visibles. | E | Enlace y producto correctos; estado de error si deja de estar visible. |
| HU-05.C05 | Publicar stock cero y stock positivo. | E + I | Cero se presenta agotado, sigue visible y no permite una cantidad positiva seleccionable. |
| HU-05.C06 | Cambiar stock con catálogo abierto en otra sesión, sin recargar manualmente. | M + I + E | Registro de latencia de AX-02, objetivo máximo 5 s; también pérdida/reconexión sin afirmar stock actualizado. |

### HU-06 · Detalle de producto · AC

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-06.C01 | Entrar desde catálogo y por URL de producto visible. | E | Mismo detalle correcto; error controlado para ID inexistente/oculto. |
| HU-06.C02 | Contrastar nombre, descripción, precio, fotografías y stock contra API/base de pruebas. | E + I + V | Valores exactos, DOP explícito e imágenes legibles; sin stock ficticio tras error. |
| HU-06.C03 | Verificar nombre del productor propietario en el detalle. | E + I | Dueño correcto aun con productos de varios productores en la base. |
| HU-06.C04 | Abrir perfil desde el enlace del productor. | E | Se llega al perfil del propietario, no al de la sesión actual. |
| HU-06.C05 | Consultar un producto de stock cero. | E + V | Mensaje agotado y selector deshabilitado; producto permanece consultable si es visible. |
| HU-06.C06 | Actualizar inventario y observar un detalle ya abierto. | M + E | Cambio automático y visibilidad revalidada según AX-02, sin recarga manual. |
| HU-06.C07 | Seleccionar cantidades positivas válidas; probar cero, negativas, superiores al stock y fracciones no permitidas. | E + I | Rechazos coherentes; al bajar el stock se avisa, sin reservar ni crear carrito/pedido. |
| HU-06.C08 | Revisar unidad de cada producto por peso y por unidad de venta. | E + V | Unidad explícita junto al precio y selector con precisión correspondiente; sin conversiones. |

### HU-07 · Preparación/publicación · AC

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-07.C01 | Intentar alta como visitante, cliente, productor propio y admin; repetir pendiente/aprobado. | I + E | Solo productor puede crear; pendiente guarda privado, aprobado publica; rol/propietario no se aceptan del cuerpo. |
| HU-07.C02 | Crear con nombre, descripción, precio DOP y cantidad permitida. | E + I | Campos persistidos con valores exactos y formulario de éxito. |
| HU-07.C03 | Añadir fotografías válidas e intentar tipo inválido, archivo interrumpido y archivo ajeno. | E + I | Imágenes asociadas al dueño; errores sin producto incompleto o exposición privada. |
| HU-07.C04 | Omitir cada obligatorio y manipular la petición para saltar validación UI. | I + E | API rechaza y no publica; conserva campos no sensibles para corregir. |
| HU-07.C05 | Probar precio cero/negativo y stock negativo; cero de stock válido. | I + E | Restricciones en servidor/base; precio positivo e inventario cero válido, sin coerción silenciosa. |
| HU-07.C06 | Publicar como aprobado y preparar como pendiente antes/después de aprobación. | I + E | Producto público al cumplirse reglas; privado no se cuenta como publicado; AX-01 prueba transición. |
| HU-07.C07 | Confirmar guardado público frente a privado y fallido. | E + V | Mensajes distintos y veraces: publicado, guardado privado pendiente, o error. |
| HU-07.C08 | Elegir categoría/unidad válidas e intentar códigos inexistentes o inactivos. | I + E | Selección persistida y validada por API; precisión de unidad aplicada. |

### HU-08 · Perfil propio · AC

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-08.C01 | Abrir sección propia con productor autenticado; repetir sin sesión/otro rol. | E + I | Acceso al dueño y denegaciones coherentes en servidor. |
| HU-08.C02 | Cambiar negocio, descripción, ubicación y contacto válido. | E + I | Persistencia de campos permitidos; datos de contacto marcados como públicos antes de guardar. |
| HU-08.C03 | Añadir y sustituir foto, probar archivo inválido. | E + I + V | Foto nueva correcta; fallo conserva anterior y no expone archivos privados. |
| HU-08.C04 | Quitar negocio/ubicación obligatorios o enviar formatos inválidos. | E + I | Error de campo y datos previos intactos; no se confirma un guardado fallido. |
| HU-08.C05 | Guardar perfil de aprobado y consultar vista pública; repetir pendiente/suspendido. | E + I | Cambios públicos solo si el productor es visible; editar no aprueba ni reactiva. |
| HU-08.C06 | Guardar cambios válidos y simular error de persistencia. | E + V | Confirmación solo tras éxito; reintento recuperable. |
| HU-08.C07 | A1 intenta editar perfil de A2 por ID/cuerpo manipulados; inyectar estado o rol. | I | Sin modificación ajena ni escalada de privilegios; comparar antes/después. |

### HU-09 · Productos e inventario propios · AC

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-09.C01 | Listar productos propios con estados visible/agotado/privado/oculto/baja y recursos de A2 presentes. | I + E | Lista propia completa con estados diferenciados, sin recursos ajenos. |
| HU-09.C02 | Editar nombre, descripción, precio e imágenes; repetir sobre producto moderado. | I + E | Cambios guardados; la edición no revierte ocultación ni cambia dueño. |
| HU-09.C03 | Actualizar cantidades de peso/entero; provocar dos escrituras con versión antigua. | I + E | Stock persistido exacto y conflicto sin pérdida silenciosa de cambios, conforme al diseño elegido. |
| HU-09.C04 | Cancelar/confirmar baja y repetirla. | I + E | Cancelar no cambia datos; confirmar marca baja lógica y oculta públicamente; conserva fila y no borra físicamente. |
| HU-09.C05 | Enviar stock negativo desde API además de formulario. | I + E | Rechazo en servidor y stock anterior intacto. |
| HU-09.C06 | Pasar inventario positivo a cero. | E + I | Agotado en gestión y vista pública; no confundir con oculto o baja. |
| HU-09.C07 | Cambiar stock con catálogo y detalle abiertos a la vez. | M + I + E | Ambos reflejan el cambio dentro del objetivo de AX-02, con valores y selección coherentes. |
| HU-09.C08 | A1 intenta editar/eliminar productos y asociar archivos de A2. | I | Denegaciones en API, filas/archivos ajenos intactos y sin datos privados en errores. |

### HU-21 parcial · Administración · JS

| Criterio fuente | Comprobación prevista | Método | Evidencia esperada |
| --- | --- | --- | --- |
| HU-21.C01 | Registrar productor y consultar estado, listado público y URL directa antes de aprobación. | I + E | Estado pendiente inicial; perfil/productos privados accesibles solo donde corresponde. |
| HU-21.C02 | ADM aprueba/rechaza pendientes y suspende aprobado; probar transición incompatible/concurrente. | I + E | Estados correctos, motivo y actor trazables; no doble transición incompatible. |
| HU-21.C03 | Consultar público antes/después de aprobar/suspender y con sesión antigua del productor. | I + E + M | Solo aprobados activos; API deniega inmediatamente según estado vigente y vistas abiertas revalidan conforme AX-02. |
| HU-21.C04 | Sprint 1: ocultar producto y editarlo como dueño. Sprint 3: moderación de reseñas, aplazada con HU-18. | I + E; aplazado en reseñas | Oculto conserva datos y no reaparece por editarlo; reseñas SIN EJECUTAR/APLAZADO, no criterio completo aprobado. |
| HU-21.C05 | Sprint 1: listar usuarios como ADM. Sprint 2: consultar pedidos, aplazado con HU-14/HU-15. | I + E; aplazado en pedidos | Lista con campos permitidos sin secretos; pedidos SIN EJECUTAR/APLAZADO, no criterio completo aprobado. |
| HU-21.C06 | Invocar panel y endpoints admin como visitante, cliente, productor y ADM. | I + E | Solo ADM autorizado en servidor; ninguna modificación o filtración desde otros roles. |

## 13. Comprobaciones de acuerdos y casos transversales

Las filas AX complementan los criterios fuente con acuerdos explícitos y riesgos del diseño. No aumentan por sí solas el alcance funcional. Los límites propuestos se prueban contra la configuración finalmente adoptada y se documentan; no se convierten en decisiones aceptadas por escribir un test.

| ID y origen | Preparación y procedimiento | Evidencia esperada / condición de salida |
| --- | --- | --- |
| AX-01 · P-01 / D-005 | P1 prepara perfil/producto completo y su media; intentar leer como visitante/C1. ADM lo aprueba; repetir con producto oculto o de baja. | Antes: accesos privados denegados, incluidos archivos por URL directa. Después: productos válidos visibles sin segunda aprobación; ocultos/bajas siguen invisibles. Capturas y respuestas API, sin depender de botones ocultos. |
| AX-02 · P-02 / D-006 | Dos sesiones conectadas; A modifica stock y B mantiene catálogo/detalle visibles. Registrar `t0` al confirmar escritura en servidor y `t1` al mostrar el nuevo valor en cada vista; usar reloj común o desfase medido. Propuesta de ensayo: diez cambios distintos, incluido paso a cero, sin recarga manual. Incluir coste de caché/red; indicar dispositivo, navegador, volumen de datos y condiciones de red. | Tabla por cambio/vista con `t1-t0`, máximo y resultado; objetivo <= 5 s en cada muestra del ensayo, no solo promedio. Repetir con suspensión/ocultación y con reconexión/regreso a pestaña: revalidar y avisar de desactualización. Una pestaña congelada o sin red no acredita fallo/satisfacción del objetivo conectado: registrar esa condición por separado. Una ejecución local no prueba disponibilidad o rendimiento de producción. |
| AX-03 · P-03 / D-007 | Crear producto DOP por libra con 1.5; por saco/docena con 1; intentar 1.5 en saco y moneda ajena; seleccionar cantidades en detalle. | Decimal por peso aceptado, fracción por unidad rechazada, DOP único en almacenamiento/API/UI; sin conversiones ni redondeo silencioso. Escala máxima de tres decimales se prueba solo si se adopta esa propuesta. |
| AX-04 · S1-01 / integridad | Fallar entre creación de cuenta/perfil y repetir registro simultáneo de correo; comprobar restricciones reales en la base de pruebas. | Rollback completo y unicidad, con reporte de la transacción. Un mock de repositorio por sí solo no acredita integridad. |
| AX-05 · S1-02 / sesiones | Login/logout, expiración, reset y suspensión con cookie anterior; mantener abierta una vista con actualización automática. | Sesiones revocadas no acceden; sondeo no renueva actividad de usuario; nunca se filtra token/hash. Identificar tiempos de configuración usados. |
| AX-06 · S1-03 / recuperación | Dos consumos del mismo token, vencimiento, nueva solicitud que invalida anterior y caída del proveedor de correo. | Como máximo un consumo; nuevo enlace entregado en buzón de pruebas; fallos no se registran como recuperación completada. |
| AX-07 · propiedad y rol | Matriz visitante/C1/A1/A2/P1/R1/S1/ADM contra mutaciones propias, ajenas y administrativas, con campos de privilegio inyectados. | Informe petición/rol/recurso/resultado y antes/después sin secretos; UI sola no acredita autorización. |
| AX-08 · S1-07 / archivos | Extensión válida con contenido falso, formato no permitido, exceso de tamaño/píxeles conforme al límite elegido, carga cortada y media ajena. Ocultar o suspender recurso ya visto. | Rechazos sin archivos ejecutables o exposición privada; error conserva edición y archivos previos válidos; originales y derivados siguen política de visibilidad. |
| AX-09 · S1-09 / concurrencia | A1 abre dos ediciones, guarda una y luego la otra con versión obsoleta; repetir en aprobación/ocultación. | Conflicto explicado y conservación del primer cambio; reintento tras leer versión actual. No se afirma resuelta sobreventa de Sprint 2. |
| AX-10 · estados de UI | Simular API lenta/caída, respuesta vacía real, sesión vencida y reconexión durante perfil/publicación. | Carga/vacío/error/privado distintos; foco y mensajes operativos, datos no sensibles recuperables y sin confirmaciones de éxito falsas. |

### Requisitos no funcionales y metas por validar

Las metas del Word siguen propuestas pendientes de validación formal. Se conserva lo medible y se identifica lo que requiere entorno/datos futuros; no se rebaja el objetivo por falta de herramientas.

| Fuente | Comprobación prevista | Evidencia esperada y límite |
| --- | --- | --- |
| RNF-01 · responsive | V/E: recorrer registro, perfil, catálogo, detalle, gestión y admin desde 360 px, tablet y escritorio. | Capturas por resolución y navegación sin recortes; no basta redimensionar una sola tarjeta. |
| RNF-02 · usabilidad | V/E: observar a usuarios representativos registrarse y publicar en hasta cinco pasos; definir paso como pantalla/confirmación necesaria antes del ensayo. | Recorrido contado, dificultades y resultado. Compra queda pendiente de Sprint 2; no probar un checkout ficticio. |
| RNF-03 · catálogo <= 3 s con 4G | M: definir fixture/volumen de imágenes y perfil 4G reproducible, caché fría/caliente separadas, tiempo hasta catálogo utilizable; propuesta de diez muestras por escenario. | Informe de tiempos, entorno y regla acordada; mostrar cada muestra y máximo. El objetivo de 3 s no es el objetivo de actualización de 5 s. Configuración de red/volumen pendientes de fijar, no resultado local extrapolado. |
| RNF-04 · navegadores | V/E: últimas dos versiones estables de Chrome, Firefox, Edge y Safari al ejecutar, registrando versión/OS. | Matriz de compatibilidad; faltantes declarados. Dos navegadores de la DoD no equivalen a cubrir los cuatro del RNF; Safari requiere acceso a entorno compatible. |
| RNF-05 · seguridad | I + revisión de código: hash, TLS en entorno desplegado, permisos por rol, consultas/validaciones y ausencia de datos de tarjeta. | Reporte de casos negativos y configuración; HTTP local no acredita HTTPS. Pago/tarjetas aún fuera de Sprint 1, no introducir captura de tarjeta. |
| RNF-06 · separación | Revisión de arquitectura y llamadas: frontend/API/PostgreSQL separados; navegador no accede directamente a la base. | Diagrama/rutas reales y revisión de límites; un monorepo no invalida separación ni acredita capacidad de escala. |
| RNF-07 · 99 % mensual | Medición operativa posterior con ventana mensual y definición de disponibilidad acordadas. | Informe de monitorización real en producción. Pendiente de despliegue/ventana; `/health` local no permite aprobarla. |
| RNF-08 · mantenibilidad | Revisión de modularidad/convenciones y comprobación de ramas/PR según política del equipo. | Cambios revisados, enlaces/commits reales; carpeta actual sin Git, no afirmar que ya hay main/develop/feature. |
| RNF-09 · integridad | I: campos inválidos enviados a API, rollback cuenta/perfil, stock no negativo, conflicto de edición y baja lógica. | Restricciones y resultados sobre base real de pruebas; transacciones pedido/inventario de compra se recuperan en Sprint 2. |
| RNF-10 · accesibilidad | V/E: teclado, foco, nombres/etiquetas, errores, contraste y anuncios de estado en flujos del alcance; auditoría automática complementaria si se incorpora herramienta. | Hallazgos por pantalla y correcciones verificadas; ni herramienta automática sola ni este checklist acreditan conformidad total WCAG 2.1 AA. |

### Definition of Done original

| Fuente (sección 8, orden original) | Evidencia requerida para cada historia futura | Estado actual |
| --- | --- | --- |
| DoD-01 · todos los criterios y PO | Resultados por Cnn/AX aplicable y aceptación explícita del PO identificado, con fecha/versión de entrega. | Sin ejecutar y PO pendiente. HU-21 conserva criterios parcialmente aplazados. |
| DoD-02 · revisión ajena y PR a develop | Revisión de otro integrante, PR y commit realmente fusionado a develop. | Pendiente; esta revisión documental del mismo agente no es revisión por otro integrante. |
| DoD-03 · móvil/escritorio y >= 2 navegadores | Registro de dispositivos/resoluciones y versiones, recorridos y capturas. | Pendiente; no reemplaza la cobertura de RNF-04. |
| DoD-04 · validaciones y roles en servidor | Informe de integración, errores y controles de propiedad/estado por API. | Pendiente; ocultar enlaces no satisface el criterio. |
| DoD-05 · sin regresiones | Reejecutar casos afectados de historias ya verificadas, registrar versión y resultados. | Pendiente; ninguna HU funcional está acreditada aún. |
| DoD-06 · entorno de pruebas y documentación | URL/versión accesible del entorno de pruebas y documentación actualizada de la entrega. | Pendiente; base local y especificación no equivalen a despliegue. |

## 14. Registro de resultados y responsables de validación

Para cada ejecución futura registrar: ID de criterio/AX/RNF, versión o commit, entorno/fixture, fecha y ejecutor, método real (automatizado/manual/visual), pasos/datos, esperado, observado, resultado (`aprobado`, `falló`, `no ejecutado` o `aplazado`) y referencia a evidencia. Un resultado comunicado por el usuario se atribuye al usuario; no convertirlo en prueba ejecutada por el agente. No almacenar contraseñas/tokens, correos reales o secretos en LOG.md o capturas.

KP y AC conservan sus módulos; JS conserva configuración y administración; FR/DS conservan los apoyos de prototipo y datos de la fuente. El equipo registra integración/usabilidad/compatibilidad. Proponer un revisor diferente del autor de cada cambio según disponibilidad, sin asignar ahora una persona nueva o presentar una revisión propia como independiente. El PO por identificar valida aceptación; su ausencia no impide escribir el plan, pero sí impide acreditar DoD-01.

Las filas aplazadas de HU-21 se recuperan con evidencia al implementar sus módulos; no se marcan aprobadas por omisión. T-004 solo registra que el plan tiene cobertura y evidencia esperada. No hay aquí resultados funcionales aprobados ni archivos de prueba creados.

Actualización T-007 / D-011: el usuario asume la revisión visual completa y pide no continuar Cowork. Se conservan los pasos V para su revisión; el agente realiza revisión de código y verificaciones automatizadas/HTTP/base de datos, sin presentar esos resultados como aprobación visual o independiente. Los archivos de pruebas B0/B1 y sus resultados existen y constan en LOG.md; las filas de aceptación siguen requiriendo todos sus métodos y DoD.

## 15. Comandos reales y alcance de las comprobaciones

Comandos inspeccionados en los manifiestos actuales. En T-004 no se ejecutaron porque era trabajo documental; T-006 los ejecutó y añadió npm test y sus tres suites, descritas abajo. No confundir estos ensayos de infraestructura con aprobación de la matriz funcional.

| Comando existente | Qué hace según archivos actuales | Qué no demuestra |
| --- | --- | --- |
| `npm run typecheck` | Ejecuta `tsc --noEmit` en los workspaces web/API. Sus tsconfig usan compilación incremental y pueden escribir caché de tipos; no asumir lectura pura. | No prueba ejecución, base de datos, permisos, UI o requisitos de negocio. |
| `npm run build` | Ejecuta `next build` en web y `tsc -p tsconfig.json` en API, generando salidas de compilación. | No ejecuta suite de integración ni valida flujo de compra/DoD. |
| `npm run lint` | Ejecuta `eslint .`; configuración incluye Next y reglas TypeScript para código de apps, excluye dependencias, generados, dist, .next y .local. | No verifica esta matriz Markdown, reglas de negocio ni accesibilidad completa. |
| `npm run test:contracts` | Compila y prueba validación/serializadores/políticas del paquete compartido. | No prueba permisos de endpoints o transacciones de servicios futuros. |
| `npm run test:api` | Genera cliente, compila API y ejecuta pruebas HTTP con servidor efímero y health simulado. | No acredita HTTP conectado a PostgreSQL real, sesiones o UI de negocio. |
| `npm run test:database` | Genera/compila y prueba migraciones/constraints/rollback/cliente en PostgreSQL temporal aislado. | No modifica el desarrollo ni implementa servicios de registro, permisos o compras. |
| `npm test` | Ejecuta contratos, HTTP base, persistencia B0 y auth B1. | No sustituye validación visual, PO o revisión de otro integrante. |
| `npm run test:auth` | HTTP y CLI B1 contra PostgreSQL temporal real: cuenta/perfil, sesiones, CSRF, rol/estado, bloqueo y admin interno. `npm test` incluye ahora también esta cuarta suite. | No acredita envío de correo B2, UI revisada por usuario, ni endpoints comerciales. |

`npm run dev`, `db:start`, `db:generate`, `db:migrate`, `db:studio` y el perfil F5 preparan/ejecutan o modifican el entorno; no son pruebas aprobadas por sí mismos. Antes de futuras migraciones, separar base de pruebas de datos existentes y revisar migraciones; no usar `format` sobre toda la carpeta como verificación sin cambios. El README explica el entorno actual, pero sus comandos de preparación no se ejecutan automáticamente por esta planificación.

Las suites B0 usan node:test; los bloques siguientes añadirán regresiones de sus servicios (autorización/propiedad, registro, sesiones y actualización) sin atribuir a los ensayos de infraestructura cobertura funcional inexistente. Los ensayos visuales/usabilidad y las validaciones humanas se mantienen. Una herramienta ausente o un fallo nunca se registra como aprobado.

## 16. Secuencia propuesta de implementación para revisión

Los bloques B0 a B8 son un orden revisable, no tareas T-xxx abiertas ni autorización para programar. No duplican el Product Backlog del Word; hacen explícitas dependencias entre sus elementos. Los responsables son los de la fuente, sin reasignación. No se prometen plazos ni se ratifican las 90 h originales.

| Bloque | Depende de | Entrega futura y responsable documental | Comprobación de salida prevista |
| --- | --- | --- | --- |
| B0 · datos y contratos compartidos | Autorización recibida en T-006; diseño T-005 | Implementado schema/migración aditiva y contratos compartidos con soporte HTTP. Las asignaciones del equipo del Word se conservan; trabajo del agente registrado en T-006. Catálogos comerciales y proveedores no se inventan. | Tests de contratos/HTTP/PostgreSQL aislado, validate/generate, typecheck/lint/build aprobados; marcador preservado y sin migrar desarrollo. B0 listo como fundamento, no como endpoints funcionales. |
| B1 · identidad y sesiones | B0 | Implementado en T-007: registro/login/logout/me/actividad, guardas, pantallas de acceso/cuenta y CLI interna. Asignaciones documentales KP/JS conservadas; trabajo del agente registrado en LOG.md. | Doce casos B1 con HTTP/CLI/PG real aprobados, más regresiones/typecheck/lint/build; visual completa a cargo del usuario y DoD pendientes. Sin admin público. |
| B2 · recuperación de contraseña | B1 y proveedor/buzón de pruebas definido | HU-03, KP; configuración de correo según coordinación del equipo. | Criterios HU-03 y AX-06, entrega real en pruebas; se puede avanzar en otros bloques si el proveedor falta, sin marcar HU-03 completa. |
| B3 · perfil y aprobación inicial | B1 y B0 | HU-08, AC; HU-21 productores/usuarios y acceso admin, JS. Estados y permisos antes de exponer perfiles. | HU-08 y parte correspondiente de HU-21; productor pendiente no visible y propietario no cambia aprobación. |
| B4 · productos y archivos privados | B3 y almacenamiento de pruebas definido | HU-07/HU-09, AC; ocultación administrativa de productos, JS. Inventario/moneda/unidades, carga de imágenes y baja lógica. | Criterios de gestión, AX-01/03/07/08/09; preparación privada, propiedad e integridad probadas. |
| B5 · catálogo y detalle público | B4, estados de aprobación de B3 | HU-04/HU-05, KP; HU-06, AC; navegación y layout responsive según apoyos de la fuente. | Criterios públicos positivos/negativos; solo aprobados activos y productos visibles, agotados y selector correctos. |
| B6 · actualización automática | B4 y B5 | Integración del cambio de stock/visibilidad en catálogo y detalle; coordinación KP/AC y JS para moderación. | AX-02 y HU-05.C06/HU-06.C06/HU-09.C07; objetivo de 5 s medido y errores de conexión tratados. |
| B7 · integración, UX y compatibilidad | B2 y B6 para salida completa; checks de cada bloque empiezan antes | Usabilidad/compatibilidad del Sprint 1, equipo; prototipos FR/DS, validación visual y regresiones por módulo. | Matriz de criterios del alcance, AX/RNF aplicables, dispositivos/navegadores y brechas documentadas; sin aplazar seguridad y validaciones hasta el final. |
| B8 · entrega y DoD | B7, PO, revisor ajeno, repositorio y entorno de pruebas disponibles | Integración/revisión/despliegue de pruebas y documentación coordinados por JS/equipo; aceptación del PO. Investigación del proveedor de pagos por DS prepara Sprint 2 sin integrar pagos. | Evidencias DoD-01 a DoD-06. HU-21 permanece parcial por reseñas/pedidos; ninguna declaración de producto terminado con criterios aplazados. |

Prototipos, definición de datos y revisión de contratos pueden prepararse antes de sus dependencias funcionales. Investigación del proveedor de pagos y prototipos de pantallas de sprints futuros se conservan en el backlog original; no obligan a desarrollar esos módulos ahora. Si cambia una regla de producto, actualizar esta especificación y la trazabilidad antes de implementar el comportamiento afectado.

T-006 a T-012 implementan B0 a B6. Planificador público secuencial, pausa/revalidación y medida local AX-02 bajo cinco segundos; evidencia con condiciones/límites en .cru/evidence. Siguiente bloque: B7, integración/UX/compatibilidad. Revisión visual/teclado/dispositivos del usuario pendiente, sin Cowork; no declarar historias completas ni DoD. Operación/backup/proveedor compartido/producción siguen pendientes de B8 y decisiones externas.

Para retomar: leer especificaciones, README y última entrada de LOG.md; al solicitar B2, concretar proveedor/buzón y abrir tarea con criterios de recuperación. Revisión visual por el usuario; comprobaciones automáticas por el agente.
