# AgroConecta: GitHub y Firebase

> **Histórico.** Desde la migración del 23-nov-2026 la demo se sirve en
> [Render](https://agroconecta-r69f.onrender.com/) con Supabase
> ([docs/render-supabase.md](render-supabase.md)). `agroconecta-2026.web.app`
> devuelve 404 y la facturación de Google Cloud está desactivada. Este documento
> se conserva para el emulador de Firestore y como registro.

El despliegue HTTPS del 2026-11-04 usó `agroconecta-2026.web.app`.
[Abrir la demo actual de AgroConecta en Render](https://agroconecta-r69f.onrender.com/).
Catálogo inicial cargado y administrador Cukiti creado. No se importaron los
usuarios ni productos del entorno SQL local.

Destino: proyecto `agroconecta-2026`, región `us-east1`, repositorio privado
[Cukiti/AgroConecta](https://github.com/Cukiti/AgroConecta).
GitHub aloja código y CI. Firebase Hosting sirve el origen HTTPS y reenvía a un
contenedor Cloud Run con Next y Nest. Firestore reemplaza PostgreSQL en ese runtime.
Las imágenes se guardan en el bucket privado `agroconecta-2026-private-media`.

## Seguridad y costes

- Blaze autorizado; cuenta elegida terminada en `814BC4`. Presupuesto de alerta
  USD 10 por mes, exclusivo del proyecto, umbrales 50/90/100 %. **No limita cargos**.
- Cloud Run: mínimo 0, máximo 1 instancia, concurrencia 8, CPU 1 y memoria 1 GiB.
  CPU sin suspensión permite terminar el despacho SMTP tras el HTTP 202; puede
  generar cargos mientras la instancia permanezca activa. Arranque en frío posible.
- El sondeo cada dos segundos genera lecturas facturables. Las listas conservan
  filtros, orden y total mediante consultas y uniones del servidor; todavía no hay
  prueba de carga, proyección de coste por audiencia ni SLA de cinco segundos en nube.
- Firestore Rules deniega acceso desde clientes. Solo la API con identidad de
  servicio accede a los datos. IAM del runtime: `datastore.user` y `objectAdmin`
  únicamente en el bucket propio. Sin claves descargadas ni Firebase Auth implícito.
- Bucket con acceso público prevenido y acceso uniforme por IAM. Es un bucket
  Cloud Storage del proyecto Firebase, usado exclusivamente mediante Admin SDK;
  no se ofrece acceso directo del cliente ni se depende de reglas Firebase Storage.
  `storage.rules` conserva la política de denegación para una futura vinculación.
- Cookie `__session`, Secure, HttpOnly, SameSite Lax, ruta `/api/v1`. Hosting
  elimina las demás cookies en reenvíos. CSRF y contraseñas conservan su política.
- Secreto CSRF en Secret Manager. No incluir `.env`, claves ni credenciales en Git,
  imágenes Docker o archivos de construcción. ADC obtiene identidad del runtime.
- Catálogo inicial aditivo. No se copian usuarios, contraseñas, imágenes ni datos
  de PostgreSQL local a la nube. PostgreSQL permanece disponible para regresiones.

## Desarrollo y pruebas

Java 21 y Node 24. `npm ci`, `npm run db:generate` y `npm run build` preparan ambos
backends; Prisma se genera para compilar la referencia histórica y no conecta SQL
en el runtime Firestore. El build requiere `DATABASE_URL` de formato válido, aunque
no se usa para desplegar Firestore.

`npm run test:firestore` inicia un emulador demo y ejecuta HTTP/transacciones reales.
No carga `.env`, no limpia bases existentes ni accede a datos de producción.
Si ya se inició el emulador en 8188, usar `npm run test:firestore:running`.
Las pruebas usan una carpeta temporal nueva para media local, conservada para inspección.
No prueban transporte Cloud Storage real; eso requiere comprobación en nube.

Para ejecutar la API con emulador, establecer las variables de
`apps/api/.env.firestore.example` en el proceso y ejecutar `npm run start -w
@agroconecta/api` desde la raíz después de compilar. El entorno SQL existente no
se sobrescribe. `FIREBASE_MEDIA_LOCAL_DIRECTORY` está prohibido en producción.

## Operación

`scripts/deploy.ps1` construye en Cloud Build, despliega el contenedor y actualiza
Hosting/reglas. Requiere gcloud/Firebase CLI autenticados y permisos del proyecto.
La CI verifica el código y no tiene credenciales Google ni despliegue automático.
Un fallo de un comando detiene el script. El despliegue usa el origen canónico
`https://agroconecta-2026.web.app`; otros orígenes no pueden hacer mutaciones.
Las variables y referencias de secretos se actualizan de forma aditiva:
un despliegue posterior conserva la configuración SMTP del operador.

T-014 usa Brevo: `smtp-relay.brevo.com:587` con TLS y remitente verificado
`developercukiti@gmail.com`. La clave exclusiva `AgroConecta-produccion-20261104`
vence el 2027-11-04 (Brevo también aplica caducidad tras 90 días de inactividad).
La clave anterior de otra aplicación se conserva. No se cambió el remitente
existente ni se contrató un plan adicional. Usuario/clave SMTP viven en Secret
Manager; Cloud Run referencia `agroconecta-smtp-user:2` y
`agroconecta-smtp-password:1`. Nunca se envían claves al chat o al repositorio.

Administrador: **Cukiti**, `developercukiti@gmail.com`, creado por vía interna;
contraseña inicial aleatoria protegida en Secret Manager y permisos temporales de
bootstrap retirados al runtime después de crear la cuenta. La contraseña propia
se establece mediante el correo de recuperación; el usuario realiza ese paso en
privado. La recepción y el cambio se comprobaron: el enlace quedó consumido, la
versión de credencial se incrementó y la sesión anterior fue rechazada. El usuario
entró después con su contraseña y la página «Mi cuenta» mostró Cukiti y el rol
Administrador. La versión del secreto de bootstrap quedó deshabilitada.

`scripts/test-admin-cloud.mjs` es un diagnóstico de arranque de una sola vez:
comprueba el acceso inicial y cierra su sesión, sin imprimir credenciales.
`scripts/verify-recovery-cloud.mjs` solicita un correo a ese administrador y espera
hasta quince minutos a que el usuario cambie su contraseña por sí mismo; comprueba
versión de credencial, consumo del token y rechazo de la sesión anterior. Ambos
requieren acceso del operador al secreto bootstrap y no forman parte de CI. Una
vez terminado el arranque, se deshabilita su versión; no son pruebas rutinarias
para ejecutarlas después sobre una contraseña ya elegida por el usuario.

`node scripts/test-cloud.mjs` es una verificación explícita para este proyecto,
con gcloud autenticado y PowerShell 7. Crea una cuenta/producto/imagen sintéticos,
prueba HTTPS/Firestore/Storage y elimina exclusivamente lo que acaba de crear.
No ejecutarlo como prueba rutinaria en CI ni contra destinos distintos. La prueba
local `scripts/test-hosting.mjs` requiere el emulador y un build con API relativa.

Catálogo: ejecutar `node apps/api/dist/firestore/sync-catalog.js` con ADC del
proyecto correcto, o como Cloud Run Job con la identidad del runtime y la imagen.
Administrador: JSON por stdin a `node apps/api/dist/auth/create-admin.js`, con
`DATABASE_PROVIDER=firestore` y `FIREBASE_PROJECT_ID` propios. Rechaza correos
existentes; no promociona cuentas ni crea un administrador público automáticamente.
No escribir contraseñas en argumentos, historial o repositorio.

El último `npm audit --omit=dev` registra seis avisos moderados transitivos del
SDK Firestore (`firestore-api`/`google-gax`/`rimraf`/`glob` y dependencias); cero
altos/críticos. `npm audit fix` compatible no los resuelve. No se fuerza un cambio
mayor de dependencias internas sin compatibilidad comprobada. La CLI de desarrollo
tiene avisos adicionales; revisar actualizaciones antes de ampliar la exposición.

Limpieza de imágenes: `node apps/api/dist/firestore/cleanup.js`, simulación por
defecto; `--apply` procesa hasta cien archivos vencidos sin asociación. Marca el
asset fallido en transacción antes de borrar exclusivamente sus dos UUID. Las
asociaciones vigentes y las imágenes de productos con baja lógica se conservan.
Los fallos de borrado son reintentables. No hay limpieza programada habilitada.

SMTP de producción está configurado en la revisión `agroconecta-00002-vsb`;
el correo real de recuperación y el cambio privado están verificados. El despacho es una cola en memoria:
no garantiza entrega ante caída del proceso; para mayor fiabilidad se necesitaría
un outbox/cola duradera. La aplicación conserva los datos actuales de desarrollo.

## Fuentes verificadas

- [Firebase Hosting y Cloud Run](https://firebase.google.com/docs/hosting/cloud-run).
- [Cookies y caché del reenvío](https://firebase.google.com/docs/hosting/manage-cache).
- [Transacciones Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions).
- [Alertas de presupuesto](https://cloud.google.com/billing/docs/how-to/budgets).
- [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
