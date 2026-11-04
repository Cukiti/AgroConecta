# B0 de AgroConecta: datos y contratos

- Seguimiento: T-005, depende de T-004. Fecha: 2026-11-04, America/Santo_Domingo.
- Entrega inicial: diseño de T-005, implementación B0 en T-006. Actualización T-007: cinco operaciones auth implementadas; las otras 23 permanecen futuras. B0 y B1 tienen ensayos automatizados; la revisión visual completa corresponde al usuario, sin Cowork.
- Fuentes: [Sprint 1](sprint-1.md), [PROJECT.md](../PROJECT.md), [decisiones](../DECISIONS.md), README y manifiestos actuales. El Word original y su backlog se conservan intactos.
- Precedencia: acuerdos D-003 a D-007 y alcance del Sprint 1; este documento concreta detalles técnicos, sin cambiar esos acuerdos. Donde afina una propuesta anterior se indica expresamente. No se exige nueva aprobación para decisiones técnicas rutinarias; se registran como diseño elegido por el agente, no como declaraciones del usuario.

## 1. Objetivo, límites y base actual

Definir un contrato común para frontend/API/persistencia antes de programar: campos, invariantes, estados, peticiones, respuestas, errores, transacciones y pruebas aisladas. El resultado permite revisar B0 y abrir posteriormente una tarea de implementación concreta, cuando se autorice código.

La base inspeccionada contiene `apps/web/app/page.tsx` (pantalla local `/`), `apps/api/src/health.controller.ts` (`GET /health`), `apps/api/src/prisma.service.ts`, `apps/api/prisma/schema.prisma` y su migración de `DevelopmentMarker`. Se conservan Node/NestJS/Next.js/Prisma declarados en los manifiestos y el adaptador PostgreSQL existente. `apps/api/prisma.config.ts` carga la conexión de entorno; no se leen secretos para diseñar.

No se crean tablas de pedidos/pagos/reseñas ni se prepara checkout, impuestos, conversión monetaria, cambio de roles, administración de clientes o un flujo de apelación. La restricción de código de T-005 se levantó para B0 en T-006: se instalaron dependencias de contratos/HTTP, se generó cliente y se verificó con migraciones/pruebas aisladas. No se migró la base de desarrollo. Proveedores y datos comerciales pendientes no se presentan como aceptados.

## 2. Decisiones técnicas de esta revisión

| ID | Diseño elegido para revisión | Relación con requisitos |
| --- | --- | --- |
| B0-D01 | Identificadores UUID; un rol inicial por cuenta; correo canónico único; fechas UTC. | HU-01/HU-02; no exponer IDs secuenciales de marcadores como IDs de negocio. |
| B0-D02 | Visibilidad pública calculada desde estado vigente de usuario/productor/producto; no guardar un booleano de publicación que quede desincronizado. | D-005, HU-04/HU-21; aprobación no necesita reaprobar cada producto preparado. |
| B0-D03 | Precio exacto DOP con dos decimales; inventario por peso hasta tres decimales y por unidad entero; rechazar exceso antes de persistir. | D-007 permite fracciones sin fijar escala; tres decimales es límite técnico elegido, revisable, no una cifra atribuida al usuario. |
| B0-D04 | Tokens opacos de sesión y recuperación, persistidos como hash; cookie de sesión y protección CSRF. | HU-02/HU-03; conservar parámetros de seguridad propuestos en Sprint 1 y concretar contrato, sin implementar criptografía. |
| B0-D05 | Mutaciones versionadas y transaccionales; no aceptar ownership, aprobación o moderación en DTO de productor. | HU-08/HU-09/HU-21 y AX-07/09. |
| B0-D06 | Media con propietario y asociación controlada; descarga vía API con visibilidad comprobada, sin URL permanente al objeto almacenado. | D-005 y AX-01/08; privacidad antes y después de moderar/suspender. |
| B0-D07 | Contrato REST `/api/v1`, respuestas explícitas sin secretos, paginación estable y errores con código. | Precisa la sección 8 del Sprint 1; `/health` permanece independiente. |

Las reglas propuestas para productor rechazado/suspendido (solo lectura privada), reactivación por administrador y reversión de ocultación conservan su carácter de propuesta de producto en Sprint 1. Los contratos admiten esos estados, pero no se declara aceptado por el usuario un flujo nuevo. No ampliar permisos por un detalle de implementación.

## 3. Tipos, campos y validación común

Especificación de tipos, no código Prisma. Todos los campos son obligatorios salvo `?`. Campos de sistema: `id`, `createdAt`, `updatedAt`; mutables del dominio incluyen `version` entero >= 1. Entrada textual de negocio se recorta en bordes; contraseñas no se recortan ni normalizan. Rechazar campos desconocidos en DTO, tipos equivocados, claves duplicadas ambiguas y valores no finitos.

| Entidad | Campos y límites de diseño | Restricciones y propietario |
| --- | --- | --- |
| User | `id`; `name` 1–120; `emailCanonical` <=254; `passwordHash`; `role` client/producer/admin; `active` boolean; `failedLoginCount` >=0; `failureWindowStartedAt?`; `lockedUntil?`; `credentialVersion` >=1; fechas | Correo canónico único y no nulo; una cuenta no cambia rol por actualizar perfil. Nunca devolver hash, contadores internos o versión de credenciales. |
| ProducerProfile | `id`; `userId`; `businessName` 1–160; `description` 0–3000; `location` 1–200; `publicContact?` <=200; `photoAssetId?`; `approvalStatus` pending/approved/rejected/suspended; version; fechas | `userId` único y FK a User; inicial pending. `publicContact` es texto de contacto público explícito, distinto de correo de acceso. Ubicación descriptiva, sin inferir coordenadas o zonas de reparto. |
| Category | `code` estable <=40; `label` 1–80; `active` | Código único, no se elimina si está referenciado; cambiar etiqueta no cambia su ID. Catálogo comercial inicial pendiente. |
| Unit | `code` estable <=40; `label` 1–80; `kind` weight/count; `quantityScale` 3/0; `active` | Para weight escala 3, para count escala 0. Código/escala inmutables mientras se referencien; índice único compuesto `(code, quantityScale)` para FK de Product. |
| Product | `id`; `producerId`; `name` 1–160; `description` 1–5000; `price` numeric(12,2); `currency` DOP; `stock` numeric(14,3); `categoryCode`; `unitCode`; `quantityScale`; `hiddenAt?`; `hiddenReason?`; `deletedAt?`; version; fechas | FK al perfil, categoría y unidad. FK compuesta `(unitCode, quantityScale)` a Unit. Precio >0 y <=9999999999.99; stock >=0 y <=99999999999.999; stock respeta escala. Sin campo público editable `published` o `producerId`. |
| MediaAsset | `id`; `ownerUserId`; `purpose` product/profile; `state` pending/ready/failed; `storageKey` único; `mime`; `sizeBytes`; `width`; `height`; `createdAt`; `expiresAt?` | FK al dueño. Una carga solo se asocia si ready y del dueño. Claves/rutas físicas y metadatos privados no aparecen en respuestas. Límites de carga en Sprint 1, revisados antes de implementar. |
| ProductImage | `productId`; `mediaAssetId`; `position` 0–4 | FK a Product y MediaAsset; único `(productId, position)` y `mediaAssetId` único. No compartir una misma carga entre varios productos; una nueva carga puede contener la misma foto. Propiedad/purpose/asociación cruzada se verifican en transacción. |
| Session | `id`; `userId`; `tokenHash` único; `createdAt`; `lastUserActivityAt`; `absoluteExpiresAt`; `revokedAt?`; `credentialVersion` | FK a User. No guardar token en claro. Comprobar user.active y versión de credenciales; estado productor vigente restringe operaciones sin depender de una cookie antigua. |
| PasswordReset | `id`; `userId`; `tokenHash` único; `createdAt`; `expiresAt`; `usedAt?`; `revokedAt?` | Expiración posterior a creación; revocar solicitudes anteriores; consumo único. Sin URL/token en respuesta HTTP, auditoría o logs de acceso. |
| ModerationEvent | `id`; `adminUserId`; `producerId?`; `productId?`; `action`; `beforeState`; `afterState`; `reason?` <=1000; `createdAt` | FK a actor y recurso real; exactamente uno de producerId/productId. No usar solo un ID de recurso sin FK. Evento append-only desde servicio administrativo. |

No hay entidad adicional de lifecycle: **refina** el campo genérico `lifecycle` de la propuesta de T-003. Un producto guardado es una preparación completa y válida (campos/carga listos); ser privado depende de aprobación y moderación, no de un estado de publicación independiente. No se introduce guardado persistente de borradores incompletos. `deletedAt` expresa baja comercial y `hiddenAt` moderación; son independientes y acumulables.

Reglas de precio/stock en el borde de API: cadenas decimales sin notación científica, coma, signo negativo, NaN o Infinity; la UI puede formatear para español, pero envía punto decimal canónico. `price` admite hasta dos decimales y se devuelve con dos; `stock` se devuelve canónico, sin ceros fraccionarios innecesarios. Validar cadena original y rango **antes** de convertir: numeric con escala fija puede redondear en PostgreSQL, por lo que el CHECK posterior no demuestra que se rechazó el exceso enviado. No aceptar `0.0004` y convertirlo silenciosamente a cero, ni aceptar cantidad negativa pequeña redondeada a cero.

Normalizar correo con recorte y minúsculas según política común del producto, sin quitar puntos ni etiquetas `+`; cliente y servidor usan la misma regla. Índice único en el valor canónico. No añadir comprobación de dominio/deliverability que bloquee registro sin estar en requisitos; la recuperación debe usar un correo capaz de recibir en pruebas.

## 4. Invariantes y transacciones

| ID | Invariante | Lugar de garantía y comprobación posterior |
| --- | --- | --- |
| B0-I01 | Registro único y perfil obligatorio si role=producer | Índice único + transacción de User/ProducerProfile; condición por rol en servicio. AX-04 / HU-01.C03/C05. |
| B0-I02 | Recursos ajenos no se mutan; campos privilegiados no se inyectan | Sesión determina userId; consulta por ID y propietario, DTO con allowlist. No un CHECK que intente consultar otra tabla. AX-07. |
| B0-I03 | Precio >0, DOP, stock >=0, precisión según unidad | DTO exacto + CHECK de valores persistidos/stock truncado según quantityScale + FK compuesta a Unit. Rechazar NaN explícitamente y probar límites. AX-03. |
| B0-I04 | Reglas públicas vigentes | PublicProducer = usuario activo y productor approved. PublicProduct = PublicProducer y deletedAt nulo y hiddenAt nulo y preparación válida. Aplicar en listado, detalle y entrega de imágenes, no solo UI. AX-01/02. |
| B0-I05 | Preparación privada no se filtra al público ni se transforma en doble aprobación | Alta/edición por pendiente permitida; media lista y campos válidos al guardar. Aprobación habilita lecturas públicas derivadas; oculto/baja no se revierten. |
| B0-I06 | Asociación de imágenes coherente y sin reutilizar una carga ajena | Bloquear registro MediaAsset; comprobar dueño, purpose y ready; evitar asociación simultánea a producto y avatar. Foto/avatar y producto usan purposes distintos. Restricción de conteo/orden dentro de transacción. AX-08. |
| B0-I07 | Token de recuperación consume como máximo una vez | Transacción con condición de no usado/revocado y expiración vigente; cambiar hash/credentialVersion y revocar sesiones/tokens juntos. AX-06. |
| B0-I08 | Mutación concurrente no pierde cambios | Actualizar `id + propietario + version` con incremento atómico; cero filas = conflicto o recurso no accesible, resuelto sin filtrar datos ajenos. AX-09. |
| B0-I09 | Moderación tiene rastro y conserva baja lógica | Cambio de estado/ocultación y evento en la misma transacción; actor admin vigente. No borrar producto/usuario en cascada por funciones de este sprint. |

FK, NOT NULL, UNIQUE y CHECK respaldan datos; invariantes entre tablas (rol de User, número de imágenes, propiedad de media, visibilidad y asociaciones) requieren servicio/transacción. PostgreSQL no garantiza con un CHECK ordinario una regla que dependa de otras filas/tablas. Las restricciones que no se expresen en el schema Prisma se documentarán y conservarán en migraciones SQL revisadas; no asumir que `prisma generate` las añade.

Orden de bloqueo propuesto para mutaciones compartidas: User → ProducerProfile → Product → MediaAsset, con IDs ordenados si hay varios; las operaciones de credenciales localizan el token y bloquean User antes de consumirlo. Registro crea User y perfil juntos. Alta/edición/baja de producto comprueba y bloquea estado del perfil dentro de la transacción para no guardar contra una suspensión concurrente. Una modificación ya confirmada antes de suspender no sigue pública después de la suspensión.

El hash de contraseña y procesamiento de archivos se calculan fuera de transacciones largas; revalidar credenciales/estado/versiones al confirmar. Archivos no participan en una transacción SQL: solo asociar cargas ready, conservar archivo anterior si falla la sustitución y limpiar huérfanos por proceso posterior. No borrar un archivo asociado basándose solo en un temporizador.

Un doble DELETE del mismo producto propio ya dado de baja devuelve éxito sin otra baja. La primera operación exige versión actual; un recurso ajeno devuelve el mismo 404 que uno inexistente. Cambio de estado administrativo repetido o incompatible devuelve conflicto; nunca agrega eventos ficticios por un reintento fallido.

## 5. Campos de petición y vistas de respuesta

Contratos definidos en packages/contracts; 28 operaciones implementadas hasta T-011, incluidas cuatro lecturas públicas B5 con vistas explícitas sin credenciales/correo de acceso/estado privado. Esto no acredita historias/DoD completas. Campos desconocidos se rechazan. `version` obligatorio en PATCH y baja DELETE `{version}`; HTTP verifica cuerpo y baja lógica idempotente. B4 conserva precisión textual de stock hasta verificar unidad; respuestas normalizan sin redondear entradas. checkQuantitySelection compara selección local positiva/escala/stock mediante enteros escalados exactos, sin reservar.

Un PATCH requiere al menos un campo de cambio además de version; rechazar campos obligatorios vacíos/null. Categoría/unidad inactivas no se admiten en altas o nuevas selecciones, pero no invalidan por sí solas la lectura de productos históricos; cambiar solo el nombre no exige reclasificar un producto ya guardado. `derivedVisibility` privado usa prioridad deleted → hidden → producer_unavailable → public, con privado pending representado por producer_unavailable y approvalStatus; ninguna de esas etiquetas es campo editable.

| Nombre | Campos admitidos | Reglas |
| --- | --- | --- |
| RegisterInput | name, email, password, role; `producer: {businessName, location}` solo para role producer | role client/producer; cliente no envía producer. Sin userId, active, approvalStatus, hash o admin. |
| LoginInput | email, password | Nunca recibir identidad/rol de cliente como fuente de autorización. |
| ResetRequestInput / ResetConfirmInput | email / token, password | Confirmación visual de contraseña ocurre en UI; API valida nueva contraseña y token. Nunca aceptar userId para seleccionar otra cuenta. |
| ProfileUpdateInput | version; businessName?, description?, location?, publicContact?, photoAssetId? | Omitido = conservar; null solo en contacto/foto opcionales = retirar. No acepta approvalStatus, userId, role o contadores. |
| ProductCreateInput | name, description, price, currency, stock, categoryCode, unitCode, imageAssetIds (orden) | currency DOP; al menos una carga válida según diseño inicial; propietario desde sesión y quantityScale desde Unit. |
| ProductUpdateInput | version; name?, description?, price?, stock?, categoryCode?, imageAssetIds? | unitCode/currency/producerId no mutables en este contrato. Conjunto de imágenes sustituye ordenadamente, no añade duplicados. Cambiar unidad de un producto existente sigue fuera del flujo propuesto; no convertir cantidades implícitamente. |
| ProducerStatusInput | version, status, reason? | Transición válida; motivo obligatorio al rechazar/suspender; aprobación puede incluir motivo. No editar datos personales desde esta ruta. |
| ProductVisibilityInput | version, hidden, reason? | Motivo al ocultar; hacer visible no elimina deletedAt ni activa un productor. Reversión conserva carácter de propuesta de producto, no aceptación nueva. |

Vistas públicas explícitas: `ProducerSummary` = id, businessName, location, photo; `ProducerPublic` añade description/publicContact; `ProductSummary` = id, producerId, name, description, price, currency, stock, unit, category, coverImage, availability; `ProductPublic` añade images y producer con id/businessName. `availability` se calcula como available/sold_out a partir del stock visible; no es campo editable. `unit` contiene code, label y quantityScale; no tasas de conversión. Foto/media se representan por id y URL de entrega controlada, no storageKey.

Vistas privadas: `CurrentUser` = id, name, email, role y producerStatus si corresponde; `ProducerPrivate` añade version y approvalStatus a sus campos de negocio; `ProductPrivate` añade version, hiddenAt/reason, deletedAt y derivedVisibility; `AdminUser` muestra id, name, email, role, active, createdAt y producerStatus, sin credenciales. Admin revisa ProducerPrivate/ProductPrivate cuando se necesita; la API pública nunca devuelve estas vistas. No serializar entidades completas con exclusiones improvisadas.

## 6. Operaciones API y resultados

Prefijo `/api/v1` en todas las filas siguientes salvo `/health`. Los valores de éxito son contratos de diseño. Las peticiones de mutación autenticadas requieren sesión y CSRF. Sin sesión: 401; rol/estado no permitido: 403; recurso ajeno o público invisible: 404. `GET /health` conserva su respuesta existente sin envoltorio nuevo.

| Método y ruta futuros | Entrada / acceso | Éxito y efecto |
| --- | --- | --- |
| `POST /auth/register` | RegisterInput / público limitado | 201, `{data:{id,role,message}}`; cuenta/perfil atómicos; no sesión automática. |
| `POST /auth/login` | LoginInput / público limitado | 200, `{data:CurrentUser,meta:{csrfToken}}` y Set-Cookie; credenciales inválidas 401 común, bloqueo 429. |
| `POST /auth/logout` | Sesión actual / CSRF | 204, revoca cookie/sesión; repetir sin cookie puede ser 204 inocuo. |
| `GET /auth/me` | Sesión válida | 200, `{data:CurrentUser,meta:{csrfToken}}`; no renueva inactividad por lectura de fondo. |
| `POST /auth/session/activity` | Sesión / CSRF; interacción de usuario en UI | 204, actualiza actividad como máximo una vez/minuto por cliente. No se llama por polling; no extiende vencimiento absoluto. |
| `POST /auth/password-reset/request` | ResetRequestInput / público limitado | 202 con mensaje equivalente exista/no exista cuenta; despacho de correo separado y fallo operativo registrable sin datos privados. |
| `POST /auth/password-reset/confirm` | ResetConfirmInput / público limitado | 200 con confirmación y nueva entrada al login; no emite cookie de sesión. |
| `GET /producers` | Público; page/pageSize | 200, lista paginada ProducerSummary de aprobados activos. |
| `GET /producers/:id` | Público | 200, `{data:ProducerPublic}` o 404 sin datos privados. |
| `GET /producers/:id/products` | Público; page/pageSize | 200, ProductSummary del dueño visible; productor invisible = 404, productor visible sin productos = lista vacía. |
| `GET /products/:id` | Público | 200, `{data:ProductPublic}` o 404. |
| `GET /categories` | Público | 200, lista de code/label activos para alta; sin edición administrativa del catálogo en este sprint. |
| `GET /units` | Público | 200, lista de code/label/quantityScale/kind activos. |
| `GET /producer/profile` | Productor propio | 200, `{data:ProducerPrivate}`. |
| `PATCH /producer/profile` | ProfileUpdateInput / dueño permitido | 200, perfil/versión nuevos; 409 si versión obsoleta. |
| `GET /producer/products` | Productor propio; paginación | 200, ProductPrivate de todos sus estados; ownership desde sesión. |
| `POST /producer/products` | ProductCreateInput / pendiente o aprobado activo | 201, `{data:ProductPrivate,message}`; mensaje privado/publicado según reglas vigentes. |
| `GET /producer/products/:id` | Propietario | 200, `{data:ProductPrivate}`; 404 si ajeno/inexistente. |
| `PATCH /producer/products/:id` | ProductUpdateInput / dueño permitido | 200, producto y versión nuevos; baja previa 409, sin sobrescribir cambios ajenos. |
| `DELETE /producer/products/:id` | `{version}` / dueño permitido | 204; marca deletedAt, conserva fila. Repetición propia de baja ya confirmada: 204. |
| `POST /producer/media` | multipart: file y purpose / dueño permitido | 201, referencia {id,state,purpose} cuando carga ready; fallo no asocia archivo. |
| `GET /media/:id` | Público solo si recurso asociado es público; privado solo dueño/admin | 200, bytes procesados; variant thumbnail/full; 404 si acceso no permitido. No redirigir a un objeto privado permanente. |
| `GET /admin/users` | Admin; paginación | 200, AdminUser paginado. |
| `GET /admin/producers` | Admin; paginación y status opcional válido | 200, ProducerPrivate paginado. |
| `GET /admin/producers/:id` | Admin | 200, ProducerPrivate para revisión. |
| `GET /admin/products` | Admin; page/pageSize, producerId UUID opcional, hidden/deleted booleanos opcionales | 200, ProductPrivate paginado; sin implementar búsqueda comercial HU-10. |
| `PATCH /admin/producers/:id/status` | ProducerStatusInput / Admin | 200, perfil/versión nuevos con evento de moderación. |
| `PATCH /admin/products/:id/visibility` | ProductVisibilityInput / Admin | 200, producto/versión nuevos con evento de moderación. |

Dos precisiones respecto a la tabla resumida del Sprint 1: descarga controlada `GET /api/v1/media/:id` concreta privacidad ya requerida; `POST /api/v1/auth/session/activity` distingue actividad de usuario del sondeo que no debe renovar sesión. No son nuevas historias de producto. Actividad está implementada en T-007; descarga de media sigue pendiente de su bloque.

Estado T-011: identidad/recuperación, perfil/admin, productos/media, categorías/unidades y lecturas públicas implementados. B5 no-store, productores aprobados/activos con rol productor y productos sin ocultación/baja con imágenes ready; filtros en listas/detalle/conteos y media. Paginación/parentesco del catálogo en snapshot, catálogo vacío 200 versus recurso no público 404. B6 automático pendiente. B1 conserva actividad separada; B2 SMTP/cola RAM; B3/B4 revalidan escrituras y mantienen baja/ocultación sin restauración/reversión y limpieza de huérfanos manual segura. Sin compras, búsqueda avanzada o nuevas capacidades administrativas.

Paginación de diseño: page entero >=1, pageSize de 1 a 100 (por defecto 20); orden productores por businessName/id, productos por createdAt/id, usuarios por createdAt/id. Respuesta `{data:[...],meta:{page,pageSize,total,totalPages}}`; sin resultados totalPages=0 y data vacía. Una página posterior al final devuelve lista vacía, no productos de otra página. Orden estable no significa snapshot entre solicitudes concurrentes: refrescar si cambia la colección.

Errores propuestos: `{error:{code,message,fieldErrors?,requestId}}`, sin valores sensibles de entrada ni stack. Códigos: 400 VALIDATION_ERROR/INVALID_RESET_TOKEN; 401 UNAUTHENTICATED/INVALID_CREDENTIALS; 403 FORBIDDEN/PRODUCER_NOT_ALLOWED; 404 NOT_FOUND; 409 EMAIL_UNAVAILABLE/VERSION_CONFLICT/INVALID_TRANSITION/RESOURCE_DELETED; 413 FILE_TOO_LARGE; 415 UNSUPPORTED_MEDIA; 429 RATE_LIMITED con Retry-After; 503 DEPENDENCY_UNAVAILABLE; 500 INTERNAL_ERROR genérico con requestId. Recuperación evita diferenciar cuenta inexistente; registro respeta la detección de duplicado documentada sin revelar identidad ajena.

El reset URL se construye desde origen configurado; token no aparece en logs, cabeceras de referer ni telemetría. Un 202 de solicitud es aceptación de proceso, no evidencia de recepción del correo. Correlacionar solicitud/despacho con el buzón de pruebas sin almacenar token en claro en la bitácora. B2 usa Nodemailer/SMTP y cola acotada en memoria: revoca anteriores al despachar, revoca el nuevo si falla SMTP, registra solo fallo operativo genérico y permite nueva solicitud. No configura ni acredita recepción en proveedor externo.

## 7. Sesión, actualización automática y caché

Sesión opaca con token aleatorio de entropía suficiente generado por librería segura, hash en Session, cookie HttpOnly, Path=/api/v1, SameSite=Lax y Secure en HTTPS; en desarrollo loopback HTTP se permite excepción local explícita. No fijar Domain a un dominio amplio. Desplegar frontend/API bajo el mismo sitio o revisar SameSite y CSRF antes de producción; el CORS local actual no admite por sí mismo esta estrategia.

Solo interacciones deliberadas de UI (navegar, escribir o confirmar) activan la ruta de actividad con frecuencia acotada; montaje, temporizador, `GET /me`, descargas y actualización automática no lo hacen. El servidor registra su propio tiempo; no acepta timestamps del cliente. Mantener la expiración propuesta de 30 minutos de inactividad y ocho horas absolutas, revocación por logout/reset y comprobación de estado vigente. Si se cambia el tiempo, actualizar contrato y pruebas AX-05.

Todo método que cambie datos autenticados, incluida actividad, verifica cabecera `X-CSRF-Token` ligada a sesión más Origin permitido. Login y GET /auth/me entregan el token de sesión en meta.csrfToken; se regenera/deriva con el componente de seguridad de B1 y no es el token de cookie ni se almacena en logs. Esto precisa su interfaz sin implementar el componente. Login/registro y recuperación públicos no requieren una sesión previa, pero exigen JSON, validación estricta de Origin contra allowlist y límites de uso; no aceptar formulario simple u origen arbitrario como atajo. El cliente web hace fetch con credenciales hacia el origen configurado y el servidor debe habilitar credenciales solo para ese origen, sin wildcard. Respuestas privadas y media controlada: Cache-Control no-store. Para lectura pública de stock/estado en Sprint 1 se elige sin caché compartida persistente, evitando que una caché invalide el objetivo de cinco segundos o filtre media tras moderación. Esto no puede retirar bytes que un usuario ya descargó; debe impedir nuevas lecturas no autorizadas.

Mecanismo implementado T-012: sondeo de rutas públicas cada dos segundos después de completar la petición anterior, mientras visible/online; timeout 2500 ms, AbortController/generación y cola acotada a una intención de revalidación, sin solapamiento. Foco/visibilidad/reconexión exigen lectura válida antes de usar cantidad como actual; pausa/error conservan selección y marcan datos desactualizados, 404 retira recurso. Sondeo credentials=omit/no-store y sin ruta de actividad. [AX-02 local](../evidence/b6-realtime.md): diez cambios, máximos catálogo 2010 ms/detalle 1893 ms. Intervalo no garantiza cinco segundos en redes arbitrarias; volumen/contexto y limitaciones registrados. Sin WebSocket/Redis/microservicios ni nueva ruta/schema.

## 8. Catálogos y fixtures sin inventar decisiones comerciales

Catálogo inicial confirmado por el usuario en T-010/D-014: Frutas, Vegetales, Granos y Tubérculos; Libra/Quintal weight/3 y Docena/Saco count/0, sin conversión. La escala 3 es la elección técnica de B0; no inferir peso de saco. syncInitialCatalog añade faltantes y preserva etiquetas/actividad, rechaza unidades existentes incompatibles. Fixtures históricos con categoría sintética test-fruta siguen siendo solo prueba; contacto, ubicación, proveedores y ampliaciones de catálogo pendientes.

Fixture aislado: C1 cliente; A1/A2 aprobados; P1 pendiente; R1 rechazado; S1 suspendido; ADM admin. Por productor crear productos con stock positivo/cero, media válida, ocultación y baja; preparar correo duplicado canónico, tokens vencidos/usados y versiones obsoletas. Contraseñas/cookies se generan localmente para la ejecución, nunca se escriben en este documento o LOG.md. No hay usuarios de prueba creados en esta tarea.

Base de pruebas, buzón y almacenamiento deben tener identificadores distintos al entorno de desarrollo y producción, y comprobación explícita de destino antes de resetear datos. `scripts/database.mjs` actual conserva datos locales: no ejecutar limpieza o migración destructiva contra `.local/` para probar. Endpoint `/health` puede verificar conexión, pero no acredita aislamiento o integridad del dominio.

## 9. Plan de migración e integración futuro, sin ejecutar

1. Leer `apps/web/AGENTS.md` y guías locales de Next antes de escribir código web; revisar manifiestos, conexión y schema reales antes de tocar persistencia. Preservar marcador, migración inicial y datos locales.
2. Con autorización de implementación, diseñar una migración nueva de tablas/índices/FK/CHECK; separar definición de esquema del aprovisionamiento administrativo. No usar `db push`, reset o borrado del historial para sustituir migraciones.
3. Revisar SQL generado, especialmente decimales, CHECK y claves compuestas; personalizar lo que Prisma 7 no exprese y documentarlo. Probar aplicar historial completo a base vacía y nueva migración a una copia sintética que ya tenga DevelopmentMarker.
4. Verificar restricciones con inserciones de prueba válidas e inválidas, unicidad y rollback real; no atribuir la integridad solo al cliente Prisma o a mocks. Regenerar cliente únicamente cuando el schema final exista y ese trabajo esté autorizado.
5. Añadir contratos/validaciones/serializadores en la API; módulos futuros de auth, productores, productos, media y admin se integran en `apps/api/src/app.module.ts`. Reutilizar PrismaService; controladores delegan reglas al servicio, no a frontend.
6. Mantener pruebas y fixtures aislados, documentar runner/comandos reales cuando se incorporen. Los actuales lint/typecheck/build siguen teniendo los límites de la sección 15 del Sprint 1; no se han ejecutado aquí.

No definir un rollback que borre usuarios/productos reales. Antes de aplicar a un entorno con datos, revisar compatibilidad y recuperación con el equipo; esta secuencia no ejecuta ni autoriza un cambio externo. El repositorio/remoto, despliegue, proveedores y PO siguen pendientes.

## 10. Revisión verificable y continuidad

| Revisión documental | Evidencia de esta entrega | Comprobación funcional posterior |
| --- | --- | --- |
| Acuerdos P-01 a P-03 | Visibilidad derivada, preparación privada, DOP/escala por unidad y actualización definidos sin reducir alcance. | AX-01, AX-02, AX-03. |
| Integridad y propiedad | B0-I01 a B0-I09 identifican DB frente a servicio/transacción; campos admitidos y privados separados. | AX-04 a AX-09 y criterios HU correspondientes. |
| Contratos completos | Matriz de rutas precisada respecto al Sprint 1; media y actividad como refinamientos trazados. | Tests de API/ruta/rol/version y UI en implementación posterior. |
| Compatibilidad de base | Rutas actuales y contratos futuros distinguidos; migración inicial conservada. | Migración en dos fixtures, conexión y build reales cuando se implementen. |

T-005 completó el diseño; T-006 implementó B0 en schema Prisma, migración nueva y packages/contracts, con pipe/filtro/JSON estricto en API. Las invariantes entre recursos que exigen servicios de negocio (ownership transaccional, preparación y autorización de operaciones) se completan al desarrollar B1/B3/B4, no mediante la mera existencia del schema o de helpers puros. Las cuestiones comerciales/proveedores pendientes siguen localizadas.

Evidencia T-006: npm test aprobó contratos/HTTP/persistencia; validate/generate de Prisma, typecheck/lint/build correctos. Test HTTP usa una dependencia de health simulada; persistencia usa PostgreSQL real temporal. Probadas migración desde vacío y actualización desde historial inicial con marcador conservado, CHECK/FK/rollback, consumo condicional de token desde dos conexiones y cliente generado. README detalla comandos. No hay UI funcional o correo verificado, ni aplicación de migración al desarrollo.

T-007 implementó B1: Argon2id, registro transaccional y sesiones/guardas/CSRF/expiración/CLI interna. Las pruebas reales constan en LOG.md y scripts/test-auth.mjs; no se implementó envío de correo ni endpoints comerciales. Siguiente bloque propuesto B2, con correo de pruebas definido. Revisión visual a cargo del usuario, sin Cowork; los contratos de otras rutas no conceden permisos por sí mismos.

Referencias técnicas consultadas el 2026-11-04: [restricciones PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html), [tipos numéricos PostgreSQL](https://www.postgresql.org/docs/current/datatype-numeric.html), [funciones no representables en Prisma Schema v7](https://www.prisma.io/docs/orm/v7/prisma-schema/data-model/unsupported-database-features). Sustentan límites de CHECK/decimales/migraciones; las elecciones concretas de este diseño son del agente.
