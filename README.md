# Hosting Firebase y migración Firestore (T-013)

La nueva arquitectura usa el repositorio privado GitHub `Cukiti/AgroConecta`,
Firebase Hosting, Cloud Run y Firestore en el proyecto `agroconecta-2026`.
[Configuración, pruebas y operación](docs/firebase.md).
`DATABASE_PROVIDER=firestore` selecciona la persistencia nueva; el entorno SQL
local y las instrucciones históricas que siguen se conservan para regresión.
Las imágenes de nube usan un bucket privado y la API valida su acceso.

# AgroConecta · entorno de desarrollo

## Integración B7

El panel nuevo, la búsqueda de productos y el carrito de T-029 usan el modo de
compras de demostración. En un entorno de ensayo con `DATABASE_PROVIDER=firestore`,
establece `SHOPPING_DEMO_ENABLED=true` en el entorno de la API. La integración
lo activa automáticamente en el emulador. El cliente puede guardar cantidades
y agrupar productos por productor. En T-030 cada grupo tiene un resumen DOP,
retiro y confirmación simulada. La aprobación crea un pedido y descuenta stock
en Firestore. En **Mis pedidos**, el cliente puede consultar el estado y cancelar
mientras esté pendiente. Desde **Panel del productor → Pedidos**, el productor
confirma, prepara y registra el retiro. Al marcarlo listo, indica el lugar y horario.

`npm run test:integration` compila con API relativa e inicia Firestore demo,
Next/Nest en un puerto efímero y un buzón SMTP local en memoria. Ejecuta los flujos
de cliente/productor/admin con navegadores sin interfaz y auditoría axe. No usa
cuentas, correo, claves ni datos de producción; no intercepta las respuestas de API.

En Windows usa Edge/Chrome instalados y los motores Firefox/WebKit de Playwright.
Preparar estos últimos con `npx playwright install firefox webkit`. En Linux usa
los motores Playwright; preparar con `npx playwright install --with-deps chromium
firefox webkit`. La CI ejecutará Chromium después del build. WebKit de Playwright
no equivale a Safari real y el viewport no equivale a un teléfono físico.

El resultado queda en `.cru/evidence/b7-integracion.json` y la matriz de cobertura
en `.cru/evidence/b7-matriz.md`. `B7_BROWSER` permite escoger un escenario por su
nombre exacto y `B7_SKIP_BUILD=1` reutiliza exclusivamente un build ya actualizado;
el comando habitual compila siempre. Las carpetas temporales de media son nuevas
y se conservan para inspección. No se guardan capturas ni credenciales en el informe.

La suite comprueba registro, perfil, imágenes/producto privado, aprobación,
catálogo/detalle, stock, conflicto de ediciones, suspensión, recuperación SMTP,
roles, errores, teclado y desbordamiento a 360/768/1280 px. La auditoría automática
complementa la revisión del usuario; no acredita WCAG, compatibilidad total, 4G,
disponibilidad mensual ni DoD. No publica cambios al terminar.

Aplicación local Next.js + NestJS + PostgreSQL/Prisma. B0 aporta persistencia y contratos; B1 implementa registro de cliente/productor, acceso, cuenta, cierre y sesiones. Perfil comercial, catálogo, recuperación de contraseña y compras continúan en los bloques siguientes; sus requisitos siguen en `.cru/` y en el documento original.

## Debug en Visual Studio Code

1. Abre esta carpeta raíz en VS Code.
2. Coloca un breakpoint en `apps/web/app/components/connection-check.tsx`, dentro de `checkConnection`, y otro en `apps/api/src/health.controller.ts`, en la consulta `developmentMarker.count()`.
3. En **Ejecutar y depurar** (`Ctrl+Shift+D`), selecciona **AgroConecta: debug completo** y pulsa **F5**.
4. Se inicia PostgreSQL, se genera Prisma, se aplican las migraciones y se compila la API. Next.js abre Edge con el depurador del navegador.
5. En el inicio, despliega **Conexión del entorno** y pulsa **Comprobar conexión**. El recorrido permite detenerte primero en el navegador y después en la API. Continúa con F5; F10 pasa a la siguiente línea y F11 entra en una función.

La API se compila antes de cada sesión de debug. Tras cambiar código de API, detén y vuelve a iniciar F5. Next.js actualiza el frontend durante el desarrollo. También hay perfiles individuales para API, web y navegador.

Al detener el debug, PostgreSQL permanece en su terminal para conservar la sesión de desarrollo. Para apagarlo, selecciona la terminal de la tarea **PostgreSQL: iniciar** y pulsa `Ctrl+C`. No ejecutes `npm run db:start` a la vez que esa tarea. Los datos persisten en `.local/postgres-utf8/`.

## Herramientas y puertos

- Node.js 24 LTS, npm y VS Code. El depurador JavaScript/TypeScript viene integrado en VS Code.
- Extensiones: ESLint, Prettier y Prisma, indicadas en `.vscode/extensions.json`.
- Web: http://127.0.0.1:3000
- API: http://127.0.0.1:3001/health
- PostgreSQL local: `127.0.0.1:5433`, base `agroconecta`.

Se usa PostgreSQL real mediante `embedded-postgres`, limitado a loopback, sin Docker ni servicio global. Es una dependencia beta fijada para este entorno local; producción y alojamiento siguen pendientes. Las credenciales de ejemplo son solo de desarrollo.

## Preparar otra máquina

```powershell
npm ci
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
npm run db:generate
```

Después usa F5. No sobrescribas archivos `.env` existentes; ajusta las copias a tu entorno. Los archivos de credenciales y los datos locales están excluidos de Git. El repositorio remoto continúa pendiente.

## Ejecutar sin depurador

Primera terminal:

```powershell
npm run db:start
```

Segunda terminal, una vez que aparezca `DATABASE READY`:

```powershell
npm run db:generate
npm run db:migrate
npm run catalog:sync
npm run dev
```

## Comprobaciones

```powershell
npm run typecheck
npm run lint
npm run build
npm test
```

`npm run db:studio` abre el explorador de datos de Prisma con PostgreSQL encendido. Para futuros cambios de esquema: `npm exec -w @agroconecta/api -- prisma migrate dev --name nombre_del_cambio` y después `npm run db:generate`.

## B0: datos y contratos

- `apps/api/prisma/schema.prisma`: usuarios, perfiles, categorías, unidades, productos, media, sesiones, recuperación y auditoría. `DevelopmentMarker` y su migración inicial se conservan.
- `apps/api/prisma/migrations/20261104000200_b0_domain/migration.sql`: migración nueva transaccional, con FK/índices y CHECK personalizados de DOP, inventario, escalas, versiones y recursos de auditoría. Conservar esos CHECK al generar migraciones futuras; Prisma no los expresa en el schema.
- `packages/contracts`: paquete `@agroconecta/contracts`, consumible por web y API. Exporta esquemas Zod estrictos, tipos, catálogo de rutas futuras, validación decimal, políticas puras de visibilidad y serializadores con campos explícitos. No registra endpoints ni sustituye los permisos de los servicios futuros.
- `apps/api/src/contracts`: pipe reutilizable por ruta y filtro de errores. La API rechaza JSON con claves duplicadas y cuerpos mayores de 128 KiB. El diagnóstico `/health` conserva su forma de respuesta.

El build de la API compila primero los contratos; `npm run typecheck` prepara sus declaraciones para los workspaces. Después de modificar schema: generar cliente antes de compilar. No editar `src/generated` manualmente.

Pruebas por separado:

```powershell
npm run test:contracts
npm run test:api
npm run test:database
npm run test:auth
npm run test:recovery
npm run test:producers
npm run test:products
npm run test:public
npm run test:poller
```

El ensayo PostgreSQL crea su propio clúster temporal con puerto y contraseña aleatorios, usa bases `b0_empty` y `b0_upgrade`, ejecuta `prisma migrate deploy` allí y lo detiene/retira al finalizar. Ignora la conexión de desarrollo para el destino del ensayo; no migra ni limpia `.local/postgres-utf8/`. Comprueba instalación desde cero, actualización conservando un marcador, correspondencia con Prisma, restricciones SQL, rollback y lectura con el cliente generado. Los fixtures son sintéticos, sin seed comercial ni administrador de producción.

Las pruebas HTTP usan un servidor local efímero y una dependencia de salud simulada; no acreditan una conexión HTTP real a la base. Las pruebas de persistencia usan PostgreSQL real. Ambas se distinguen de los ensayos de UI, permisos funcionales, correo y actualización de cinco segundos, pendientes de bloques posteriores.

Esta entrega no aplica la migración al desarrollo existente. Antes de arrancar con F5 o ejecutar `npm run db:migrate`, revisar la migración nueva y la conexión de destino; esos pasos sí modificarán la base seleccionada. Las reglas entre tablas que requieren servicios/transacciones (ownership de archivos, preparación completa y autorización administrativa) se implementarán con sus funcionalidades, no solo con el esquema.

## B1: registro y sesiones

Rutas web: `/registro`, `/iniciar-sesion`, `/cuenta`. El registro de productor solicita negocio y ubicación y crea un perfil **pendiente**, sin publicarlo ni iniciar sesión automáticamente. El acceso muestra la identidad y el rol de la cuenta; las pantallas no simulan un catálogo o una administración todavía inexistentes. La recuperación por correo está implementada en B2, descrita abajo.

La API implementa `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` y `POST /api/v1/auth/session/activity`. Registro/login públicos solo admiten JSON desde `WEB_ORIGIN` exacto; mutaciones de sesión comprueban origen y `X-CSRF-Token`. `me` y login devuelven la identidad pública para la cuenta, el token CSRF y los vencimientos, nunca hash de contraseña ni token de sesión.

Contraseñas Argon2id (19 MiB, dos iteraciones, paralelismo 1); se limita el trabajo concurrente y su cola. Sesión aleatoria de 256 bits, solo su SHA-256 persiste en PostgreSQL. Cookie `agroconecta_session`, HttpOnly, SameSite=Lax y Path=/api/v1; Secure con HTTPS. Ni la cookie de sesión ni el CSRF se guardan en localStorage: CSRF permanece en memoria de la interfaz y la cookie HttpOnly la administra el navegador.

Sesión: 30 minutos sin actividad del usuario, máximo absoluto de ocho horas. `me`, sondeos y enfoque de la ventana no renuevan actividad. La interfaz envía actividad ante interacciones reales, como máximo una vez por minuto. Logout revoca la sesión y login rota la cookie anterior. Desactivación o cambio de credentialVersion invalidan sesiones; los guardas consultan el rol y estado vigentes, no una copia de privilegios en la cookie. B2 utiliza esa revocación al restablecer la contraseña.

Cinco intentos fallidos bloquean la cuenta durante 15 minutos, persistidos en User y serializados por bloqueo de fila. También hay límites por IP de conexión (20 registros o 60 logins por 15 minutos) y límites acotados para cuentas inexistentes. Los límites por fuente son **por instancia**, en memoria; para despliegue multiinstancia se debe definir almacenamiento compartido. La aplicación no confía en X-Forwarded-For; detrás de un proxy real se necesita configurar explícitamente qué proxy se considera confiable, antes del despliegue.

Desarrollo: `WEB_ORIGIN=http://127.0.0.1:3000` debe coincidir con la URL del navegador (localhost y 127.0.0.1 no son intercambiables para esta validación). Si falta `AUTH_CSRF_SECRET`, se genera uno efímero por proceso. En producción, `NODE_ENV=production` exige WEB_ORIGIN HTTPS y un AUTH_CSRF_SECRET privado de al menos 32 bytes, compartido entre las instancias. No se incluyen secretos reales en el repo ni se modifica `.env` existente.

### Aprovisionar administrador internamente

No existe registro público de admin ni promoción de una cuenta existente. La herramienta espera por stdin un JSON de nombre/email/password, aplica la política de contraseña y crea una cuenta nueva; no acepta contraseña por argumentos ni la imprime. Solo ejecutarla contra la base que se pretende modificar, con migraciones aplicadas. **No se ha creado un administrador en la base de desarrollo.**

Ejemplo PowerShell interactivo para que el operador introduzca sus propios datos sin guardar la contraseña en un archivo o comando literal:

```powershell
$adminName = Read-Host 'Nombre del administrador'
$adminCredential = Get-Credential -Message 'Correo y contraseña nueva (15 a 128 caracteres)'
@{ name = $adminName; email = $adminCredential.UserName; password = $adminCredential.GetNetworkCredential().Password } |
  ConvertTo-Json -Compress | npm run admin:create
Remove-Variable adminCredential, adminName
```

`npm run test:auth` migra únicamente una base PostgreSQL temporal y prueba los endpoints reales, registro duplicado concurrente, rollback real, cookie/hash, origen/CSRF, rotación/logout, expiraciones con reloj controlado, bloqueo de cuenta, permisos vigentes, límites por IP y CLI de admin. No necesita Cowork ni modifica el desarrollo. `npm test` incluye esta suite y las regresiones de B0.

### Revisión de la interfaz

Por preferencia del usuario, las revisiones visuales en Cowork las realiza el usuario. El agente continúa con pruebas automatizadas, revisión de código y typecheck/lint/build. Ningún resultado automático se presenta como aprobación visual, revisión por otro integrante o aceptación del PO.

Para revisar sobre tus datos locales: utiliza F5 como arriba (reaplica solo migraciones pendientes) y abre la web en la URL configurada. Comprueba registro de ambos roles, productor pendiente, errores/duplicados, recarga de cuenta y cierre de sesión, móvil/teclado y los navegadores acordados. Usa datos de prueba adecuados al entorno; no hay seed comercial automático.

## B2: recuperación de contraseña

Desde «¿Olvidó su contraseña?» se accede a `/recuperar-contrasena`; el correo abre `/restablecer-contrasena#token=…`. La solicitud devuelve 202 con el mismo mensaje para cuentas existentes, inexistentes o desactivadas; **no confirma entrega**. Las dos operaciones públicas son `POST /api/v1/auth/password-reset/request` y `POST /api/v1/auth/password-reset/confirm`, con JSON estricto, Origin y límites independientes por operación/IP (20/15 min) y por correo canónico (5 solicitudes/15 min), todos por instancia.

El token tiene 256 bits aleatorios, solo persiste SHA-256 y vence a los 15 minutos. El fragmento no se envía al servidor de la página; esta declara `no-referrer` y elimina el fragmento del historial al interactuar con el formulario, conservándolo solo en memoria. No copiar enlaces completos a logs o analítica. El origen del enlace viene exclusivamente de WEB_ORIGIN. Al despachar una nueva solicitud se revocan los enlaces anteriores; no se cambia la contraseña ni se bloquea el login. Confirmar consume el token y actualiza Argon2id/credentialVersion en la misma transacción que revoca sesiones y demás enlaces. La interfaz confirma y enlaza al login; no inicia sesión automáticamente.

### Probar el correo sin envíos externos

En otra terminal ejecuta `npm run mail:inbox`. Abre el buzón en `http://127.0.0.1:8025` y recarga para ver los mensajes. El SMTP escucha en `127.0.0.1:1025`, mantiene los últimos 100 correos en RAM y **no los reenvía**; al detenerlo se pierden. Es una herramienta local de desarrollo con acceso a los enlaces de prueba, no un servidor de producción. Se pueden cambiar puertos con LOCAL_SMTP_PORT y LOCAL_INBOX_PORT.

Añade a tu `apps/api/.env` existente las variables de ejemplo SMTP_HOST=127.0.0.1, SMTP_PORT=1025 y SMTP_FROM=recuperacion@agroconecta.test y reinicia la API. No reemplaces el resto del archivo. Con web/API/base iniciadas, registra una cuenta de prueba, solicita recuperación y abre el enlace del buzón. Comprueba también enlace anterior/usado/vencido, repetir contraseña, error y cierre de sesiones. La revisión visual, teclado y navegadores sigue a cargo del usuario. No se modificó tu `.env` ni se envió correo a cuentas externas durante esta entrega.

SMTP de producción: configura SMTP_HOST, SMTP_PORT, SMTP_FROM y las credenciales privadas SMTP_USER/SMTP_PASSWORD cuando el proveedor las requiera. Puerto 465 usa TLS implícito; otros puertos exigen STARTTLS fuera de loopback o con NODE_ENV=production, manteniendo validación de certificados. Sin SMTP_HOST la solicitud falla explícitamente con 503 para todas las cuentas. Con transporte configurado pero envío rechazado, la respuesta pública sigue siendo genérica, se revoca ese token y se registra únicamente RESET_DISPATCH_FAILED, sin destinatario, contraseña, token o error SMTP crudo. Un proveedor externo y su recepción real aún no han sido configurados/verificados.

La cola de despacho es secuencial, acotada a 100 solicitudes, **en memoria y sin reintentos automáticos ni garantía durable**: una caída puede perder solicitudes aceptadas; el usuario puede pedir otro enlace. El cierre ordenado deja de aceptar solicitudes, espera despachos y después desconecta Prisma. Para despliegue con entrega durable/múltiples instancias debe definirse una cola/operación compartida y conservar la regla de no persistir tokens en claro. No se atribuye a esta versión una garantía de entrega de producción.

`npm run test:recovery` ejecuta HTTP, SMTP real de loopback (buzón en RAM) y PostgreSQL temporal con migraciones. Cubre normalización/respuesta genérica, recepción del enlace, invalidación, caducidad exacta, política de contraseña, origen/DTO, concurrencia, rollback de un fallo SQL, revocación, fallo SMTP, desactivación y cuotas. No acredita compatibilidad visual o aceptación del PO. No requiere nueva migración de B2.

## B3: perfil y aprobación inicial

El productor entra desde **Mi cuenta → Consultar mi perfil** (`/productor/perfil`). Puede editar negocio, descripción, ubicación y contacto público, añadir/sustituir/quitar foto y guardar con confirmación. Negocio/ubicación son obligatorios; el correo de acceso no se publica como contacto. Pendientes y aprobados pueden editar; rechazados/suspendidos conservan consulta privada. Editar no cambia aprobación ni reactiva. La actualización usa `version`: un conflicto conserva la edición y permite recargar expresamente, descartando cambios solo tras confirmación.

El administrador entra desde **Mi cuenta → Administrar usuarios y productores**. `/admin/usuarios` lista identidad/correo/rol/actividad/fecha; `/admin/productores` filtra por estado y pagina, y `/admin/productores/[id]` revisa el perfil y foto. Se confirma antes de aprobar/rechazar un pendiente o suspender un aprobado; rechazo/suspensión requieren motivo. Cambio de estado y evento de auditoría se confirman o revierten juntos. Una repetición/transición incompatible recibe 409, sin otro evento. Reactivación y gestión de cuentas cliente no están habilitadas. Sigue vigente la CLI interna `npm run admin:create` para que el operador cree su propia cuenta nueva: no se ha creado un admin real en esta entrega.

API: `GET/PATCH /api/v1/producer/profile`; `GET /api/v1/admin/users`, `/admin/producers`, `/admin/producers/:id`; `PATCH /api/v1/admin/producers/:id/status`. Roles, sesión y estado se comprueban en servidor; mutaciones requieren Origin/JSON/CSRF. Las transacciones vuelven a comprobar sesión/credenciales/rol/estado y serializan sobre User antes de editar/moderar; usuario propietario y estado nunca vienen del cuerpo. Lecturas privadas usan no-store. Listas tienen orden estable, paginación estricta y conteo/filas en snapshot transaccional; páginas posteriores al total devuelven lista vacía.

Fotos: `POST /api/v1/producer/media` acepta multipart con `purpose=profile` y un `file`; B4 amplía la misma ruta con purpose=product. Hasta 5 MiB, JPG/PNG/WebP reales (sin confiar en extensión/MIME), sin animación, máximo 20 megapíxeles y 10 000 por lado. Se decodifica/reorienta con sharp, se retiran metadatos y se crean WebP de hasta 1600 y 320 píxeles con nombres UUID. Cuatro cargas simultáneas y 20 cargas por usuario/IP cada 15 minutos, por instancia. Una carga no sustituye la foto hasta guardar el perfil. La asociación verifica dueño, propósito, estado ready, caducidad y exclusividad dentro de la transacción; fallo conserva la foto anterior. Cargas nuevas caducan para asociación a las 24 horas; se quita esa caducidad al asociarlas.

`GET /api/v1/media/:id?variant=full|thumbnail` comprueba acceso en cada petición y entrega bytes con no-store/nosniff. Foto sin asociar o de pendiente/rechazado/suspendido: solo dueño/admin; foto asociada a productor aprobado y cuenta activa: pública. Sustituir/quitar foto o suspender/desactivar retira el acceso anónimo al archivo anterior. No hay URLs permanentes al disco ni acceso estático a la carpeta. Solo se retiran automáticamente archivos recién generados por una carga fallida; B4 añade limpieza de huérfanos por CLI; capacidad total y almacenamiento compartido siguen pendientes de despliegue.

Desarrollo usa `.local/media` relativo al directorio de trabajo de la API (normalmente `apps/api/.local/media`), excluido del repo. Para otra ubicación configura MEDIA_DIRECTORY absoluto y privado; producción exige configurarlo explícitamente fuera de cualquier directorio servido públicamente. Disco local no acredita almacenamiento compartido, backup ni despliegue multiinstancia. No se modificó `.env`, datos locales o migraciones, ni se subieron archivos a un proveedor externo.

`npm run test:producers` usa PostgreSQL, HTTP y archivos reales dentro de un clúster temporal separado. Verifica permisos/propiedad, versiones y concurrencia, aprobación/auditoría/rollback, imágenes falsas/excesivas/metadatos, asociación ajena, sustitución y retirada pública al suspender, paginación extrema, permisos revocados y limpieza de archivos nuevos tras fallo SQL. La suite completa conserva regresiones B0 a B2. No se ha realizado revisión visual con Cowork.

Para tu revisión: con base/API/web iniciadas, entra como productor, modifica el perfil y prueba cargar una imagen válida y otra inválida. Con tu admin interno, revisa el pendiente, confirma aprobación y después suspensión con motivo; comprueba otra sesión abierta, conflictos entre ventanas, móvil y teclado. Catálogo público y propagación automática de cinco segundos se verificarán en B5/B6; no se declara completada toda HU-08 ni HU-21 por este bloque.

## B4: productos, inventario y moderación

**Mi cuenta → Mis productos e inventario** abre `/productor/productos`. Permite crear en `/productor/productos/nuevo`, consultar/editar en `/productor/productos/[id]/editar`, ordenar hasta cinco imágenes y dar de baja con confirmación. Se guarda precio por unidad en DOP y stock exacto; peso admite hasta tres decimales, docena/saco solo enteros (también se rechaza `1.000` por precisión enviada). Cero significa agotado. La unidad/currency/dueño se conservan al editar. Negativos, fracciones incompatibles o redondeo implícito se rechazan antes de persistir.

El productor pendiente prepara productos privados; al aprobarse su cuenta quedan habilitados salvo ocultación o baja. Rechazados/suspendidos conservan consulta propia, sin escrituras. Las versiones detectan ediciones concurrentes y cambios de moderación; el formulario conserva datos ante error y permite recargar expresamente. La baja es lógica e idempotente: conserva fila, stock y referencias de imagen, retira acceso público y bloquea nuevas ediciones. No hay restauración habilitada.

### Catálogo inicial acordado

El usuario aprobó Frutas, Vegetales, Granos y Tubérculos; Libra/Quintal por peso (escala técnica 3), Docena/Saco enteros, sin conversiones. `npm run catalog:sync` añade las opciones faltantes a la base configurada en `apps/api/.env`, sin sobrescribir etiquetas/actividad existentes; si encuentra una unidad con significado/escala incompatibles, falla y revierte. No crea usuarios ni productos. F5 lo ejecuta después de migrar/generar/compilar la API para preparar opciones sin otro paso manual. Sin depurador, ejecútalo una vez después de migrar. La herramienta se probó en la base temporal; no se ejecutó contra tus datos de desarrollo durante esta entrega.

API: catálogos públicos `GET /api/v1/categories` y `/units`; gestión propia `GET/POST /api/v1/producer/products`, `GET/PATCH/DELETE /api/v1/producer/products/:id`; administración `GET /api/v1/admin/products` y `PATCH /api/v1/admin/products/:id/visibility`. Listas paginadas con orden estable y conteo/filas en snapshot; filtros administrativos producerId/hidden/deleted estrictos. JSON, Origin y CSRF en escrituras, ownership desde sesión, revalidación de permisos/estado dentro de transacción y bloqueo User compartido con suspensión/perfil. Categorías/unidades inactivas no admiten altas o nuevas selecciones; siguen siendo legibles y no impiden editar otros datos históricos. B5 añade los endpoints públicos de catálogo/detalle descritos abajo.

### Imágenes y moderación

La carga existente admite `purpose=product` además de profile con los mismos límites y procesamiento B3. Solo se asocian recursos propios ready del propósito correcto, no caducados y no usados por otro recurso. Imágenes se sustituyen/ordenan en la transacción del producto: un error revierte campos, orden y asociaciones, conservando la versión anterior. Adjuntar libera caducidad; retirar una imagen o foto programa 24 horas de gracia para limpiar si sigue huérfana. Los enlaces de imagen se comprueban en cada petición: pendiente/suspensión/ocultación/baja/reemplazo impiden nuevas lecturas anónimas, dueño/admin mantienen acceso privado. No se pueden retirar bytes ya descargados por un usuario.

**Mi cuenta → Moderar productos** abre `/admin/productos`, con imágenes/datos, filtros de ocultación/baja y motivo obligatorio. Desde revisión de un productor se abre su lista filtrada sin introducir IDs técnicos. Ocultar pide confirmación y conserva propiedad, inventario y producto; estado/evento se guardan juntos y se revierten ante fallo. El dueño puede editar un producto oculto, pero no levantar la moderación. Reintentos incompatibles y versiones obsoletas devuelven conflicto sin duplicar auditoría. No se habilita reversión de ocultación, todavía propuesta fuera del alcance inicial.

### Limpieza de archivos huérfanos

`npm run media:cleanup` muestra un resumen **sin modificar datos o archivos**. `npm run media:cleanup -- --apply` aplica un lote de hasta 100 candidatos caducados no asociados a perfil/producto en la base y MEDIA_DIRECTORY configurados. Solo ejecutar contra el destino previsto. Vuelve a comprobar asociaciones bajo el mismo bloqueo User antes de marcar el recurso failed e inutilizar su asociación; luego retira únicamente sus dos archivos UUID dentro de la carpeta privada. Nunca recorre carpetas ni borra filas o imágenes asociadas, incluidas las de productos dados de baja. Conserva el registro; un fallo de disco permite reintentar, y un retiro completado no vuelve a escanearse. Claves de archivo manipuladas se rechazan y se informa error. No hay temporizador ni limpieza automática del disco de desarrollo; las pruebas aplicadas usan solo archivos del sandbox temporal.

El disco local privado sigue siendo una opción de desarrollo; producción requiere MEDIA_DIRECTORY explícito absoluto, operación de backup/almacenamiento compartido, cuotas globales y ejecución coordinada de limpieza. Esta entrega no configura un proveedor ni garantiza disponibilidad multiinstancia. B5/B6 añaden catálogo público y actualización automática con ensayo local; producción, compras y pedidos siguen pendientes.

Prueba propia: `npm run test:products`, con PostgreSQL/HTTP/imágenes/CLI reales aislados, incluye catálogos idempotentes, decimales, ownership, permisos, concurrencia/rollback, asociación/sustitución privada, baja, ocultación y limpieza segura. Para tu revisión manual, usa F5 y datos de prueba: productor pendiente crea producto, admin aprueba y oculta, propietario edita inventario y da de baja; prueba errores, dos ventanas, móvil y teclado. La revisión visual sigue a cargo del usuario, sin Cowork. No se declaran completadas HU-07/HU-09/HU-21 o la DoD por compilar y probar el bloque.

## B5: productores, catálogo y detalle público

Inicio y la navegación enlazan `/productores`, accesible sin sesión. Presenta productores aprobados con cuenta activa, nombre, ubicación y foto opcional, con paginación estable. `/productores/[id]` muestra descripción/contacto explícitamente público y catálogo propio; un catálogo vacío se distingue de error o productor no disponible. Las fichas enlazan `/productos/[id]`, con fotografías, descripción, precio DOP por unidad, categoría, unidad, inventario y vínculo al productor. Agotados permanecen visibles y se identifican como tales.

API: `GET /api/v1/producers`, `/producers/:id`, `/producers/:id/products` y `/products/:id`, sin autenticación obligatoria. Las 28 operaciones previstas de B0 están implementadas a nivel de endpoints, lo que no acredita todas las historias ni su DoD. Productores no aprobados, inactivos o sin rol producer no son públicos; ocultación/baja/estado del productor e imágenes incompletas excluyen productos. El mismo filtro se aplica por ID y en listas/conteos; conocer el ID o tener sesión de dueño/admin no amplía la respuesta pública. No se exponen correo de acceso, estado/versión internos, motivos privados, hashes, claves de archivo o datos de sesión. Consultas públicas no renuevan actividad. Cache-Control no-store y fetch sin caché; no cookies emitidas por esas lecturas.

Paginación pública: page >= 1, pageSize 1–100 (20 por defecto); productores por nombre/ID y productos por fecha/ID, sin búsqueda avanzada de HU-10. Conteo/lista y comprobación del productor del catálogo comparten snapshot de lectura. Productor visible sin productos responde 200 vacío; recurso no público/inexistente responde 404 genérico. Formato UUID/query inválido responde 400. Categoría/unidad histórica inactiva no retira un producto por sí misma.

El detalle tiene selector **local** de cantidad positiva, entera o hasta tres decimales por peso y sin superar el stock mostrado. Compara valores con enteros escalados exactos, sin redondear o convertir unidades. Cero deshabilita el campo y señala agotado. No genera carrito, reserva, pedido ni acción de compra. Actualizar disponibilidad mantiene el texto de la selección y, si el nuevo stock es menor, avisa y exige corregirlo. Para cantidades usa punto decimal y ningún separador de miles.

B5 incorporó botones de actualización manual; B6 añade sondeo/reconexión/enfoque y ensayo local del objetivo de cinco segundos, descritos abajo. Mientras consulta se indica carga y no valida cantidad contra datos pendientes; un error conserva datos anteriores identificados como posiblemente desactualizados, bloqueando validación de cantidad y permitiendo reintentar. Un 404 confirmado retira la ficha/catálogo y muestra no disponible. Resultados tardíos de otra ruta/consulta se descartan. La validación de UUID de las páginas se ejecuta en servidor; los datos públicos se consultan desde el cliente para revalidarlos, sin caché HTML de fichas con stock incrustado.

`npm run test:public` usa HTTP, PostgreSQL y media real dentro del sandbox: estados/aprobación/actividad, acceso directo, paginación, perfil opcional, catálogo vacío, campos permitidos, agotados, edición, retirada pública y sesión sin renovar. Contratos prueban selector y límites exactos, incluyendo fracciones, enteros, cero y reducción de stock. El HTML compilado y tipos/lint no sustituyen la revisión visual. Para revisarlo, reinicia con F5 y abre `http://127.0.0.1:3000/productores`; usa productor/productos de prueba aprobados mediante las pantallas internas. Comprueba enlaces directos, vacío/error/no disponible, imágenes, cantidades, móvil y teclado. La revisión visual sigue a cargo del usuario, sin Cowork. No se insertaron productores/productos reales ni se modificó la base de desarrollo en esta entrega.

## B6: actualización automática y objetivo de cinco segundos

Las vistas públicas de productores, perfil/catálogo y detalle ahora consultan automáticamente cada dos segundos mientras el documento está visible y conectado. Cada recurso mantiene una sola petición activa: la siguiente se programa al terminar la anterior. Foco, regreso a pestaña, reconexión y botón manual invalidan respuestas anteriores y solicitan revalidación inmediata; si hay una petición en curso se cancela y se espera a que termine antes de iniciar otra. Al desmontar se retiran listeners/temporizadores y se ignoran respuestas tardías. No se incorporan WebSocket, Redis o nuevos endpoints.

El timeout de lectura es de 2500 ms. En una consulta periódica normal se conserva la última lectura sin bloquear el campo a cada ciclo; una pérdida de conexión, pausa, timeout/error o revalidación por foco/reconexión marca los datos como pendientes/desactualizados y deshabilita validar cantidades hasta una lectura válida. Se conserva el texto de la selección, incluso al bajar stock o llegar a cero. Un 404 confirmado retira perfil/producto y mantiene reintentos controlados; datos viejos no reaparecen por respuesta tardía. Un fallo no se convierte en vacío ni en confirmación de disponibilidad. Las consultas siguen no-store y credentials=omit; el sondeo no llama actividad de sesión ni prolonga sus vencimientos.

`npm test` añade seis casos de planificador con tiempos controlados a todas las regresiones API/base. `npm run test:realtime` genera/compila API y web, ejecuta esos casos y después inicia su propia API/PostgreSQL/Next y **Edge sin interfaz** para comprobar DOM real. Requiere Microsoft Edge instalado; PLAYWRIGHT_CHANNEL permite otro canal instalado soportado. No usa Cowork, perfil de navegador del usuario, capturas ni revisión visual. Playwright redirige las rutas API del build al puerto efímero de Nest mediante route.fetch, sin fabricar respuestas ni cambiar su contenido; por eso no hay que tocar `.env.local` o usar la base de desarrollo. Cierra únicamente sus procesos y recursos de prueba.

La [tabla AX-02](.cru/evidence/b6-realtime.md) y el [registro de tiempos](.cru/evidence/b6-realtime.json) recogen diez cambios distintos, incluido cero, desde retorno confirmado de la transacción en servidor hasta texto/atributo actualizados del DOM de catálogo y detalle. Productor escritor por HTTP y cliente lector en dos contextos Edge 1280×900, reloj Date.now del mismo host, Next compilado y un productor/producto en red local. Máximos observados: **2010 ms en catálogo y 1893 ms en detalle**, ambos <=5000 en cada muestra. También pasan selección conservada, sesión sin renovación por sondeo, offline/reconexión, visibilidad/foco, error/timeout y retirada de ocultos/suspendidos/media.

La medición demuestra ese ensayo local y su volumen, no garantiza producción, redes arbitrarias o cumplimiento en otros navegadores. La pausa de pestaña se ensaya con evento/propiedad de visibilidad simulados en el DOM; no prueba throttling real del sistema operativo. El intervalo de dos segundos no garantiza por sí solo un máximo de cinco: petición/red/render y volumen forman parte del objetivo. Para tu revisión, abre catálogo y detalle junto a una sesión de productor, cambia stock y comprueba selección, agotado, pérdida de conexión y moderación. Revisión visual/móvil/teclado/múltiples navegadores y aceptación PO siguen pendientes en B7/B8, sin Cowork salvo instrucción posterior.

## Iconos pixel art e inicio · T-020

La web integra el árbol V3 aprobado y su adaptación móvil, el emblema y los iconos del kit Aseprite. Se conservan texto, nombres accesibles y acciones de los controles. El árbol ya aparece formado; solo reproduce una brisa breve al entrar una vez por pestaña y al interactuar con su zona. Las raíces y el tronco permanecen fijos. La composición reserva una columna en escritorio y espacio propio en móvil.

Los iconos usan PNG estático y cargan el atlas al foco/hover o ante una operación real. Espera dura mientras la petición siga pendiente; éxito/error solo se asignan desde resultados reales. Subir archivos y guardar tienen estados separados. El movimiento reducido evita animación y descarga de atlas; los PNG/textos siguen disponibles si falla el atlas o JavaScript. El fallo del propio PNG no elimina texto, enlace o botón.

`PixelButton`/`PixelLink` centralizan tamaño, variante de fondo e icono decorativo. Los enlaces decorados llevan prefetch desactivado por defecto: se eliminó una incidencia reproducida de precarga RSC en WebKit durante navegación/autenticación. Se puede optar explícitamente a prefetch por enlace si se justifica. No se intercepta la navegación o el envío para terminar gestos. El sondeo automático de stock no dispara efectos.

Fuentes editables en [kit Aseprite](design/aseprite/kit/README.md); solo 116 PNG de runtime se copian a `apps/web/public/pixel`, sin originales o referencias. Después de modificar/exportar el arte:

```powershell
npm run assets:pixel
npm run build
npm run test:pixel-web
npm run test:integration
```

`test:pixel-web` requiere un build existente y abre un servidor Next temporal sin API; comprueba solo UI/recursos, fallback, movimiento reducido, capturas y 200 % de zoom CSS. La suite integrada usa Firestore demo, SMTP RAM y servidor completo, sin credenciales o datos de producción; la evidencia actual se guarda en `.cru/evidence/t023-integracion.json` (opcional AGRO_INTEGRATION_REPORT), conservando T-020 y B7 históricos. T-023 añade regresión de cambio de secciones/reapertura de revisión/filtro/teclado/historial administrativo. [Entrega visual y límites](.cru/evidence/t020-integracion.md). Sin publicación automática; revisión visual del usuario y DoD de B8 siguen pendientes.

## Referencias

- [Debug de Next.js](https://nextjs.org/docs/app/guides/debugging)
- [Depuración Node.js en VS Code](https://code.visualstudio.com/docs/nodejs/nodejs-debugging)
- [Prisma con NestJS](https://www.prisma.io/docs/guides/nestjs)
- [PostgreSQL integrado para desarrollo](https://github.com/leinelissen/embedded-postgres)
- [Transporte SMTP de Nodemailer](https://nodemailer.com/smtp)
- [Buzón SMTP de pruebas](https://nodemailer.com/extras/smtp-server) y [MailParser](https://nodemailer.com/extras/mailparser)
- [Carga de archivos en NestJS](https://docs.nestjs.com/techniques/file-upload) y [procesamiento sharp](https://sharp.pixelplumbing.com/api-constructor/)
- [Canales de navegador Playwright](https://playwright.dev/docs/browsers) y [redirección de peticiones de prueba](https://playwright.dev/docs/api/class-route)
