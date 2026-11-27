# AgroConecta en Render y Supabase

AgroConecta conserva Next, Nest y la autenticación de la aplicación. Render
sirve la web y la API desde el mismo origen. Supabase aporta PostgreSQL y un
bucket privado. Las cuentas conservan su contraseña. El cambio de origen
requiere volver a iniciar sesión y solicitar de nuevo cualquier enlace de
recuperación pendiente.

La [demo pública](https://agroconecta-r69f.onrender.com/) sirve desde Render Free
con los registros importados en Supabase Free. La portada, la API y el
inicio de sesión se comprobaron en Render el 23 de noviembre de 2026.
Los 36 archivos de imagen originales se restauraron y se verificaron por SHA-256.
La recuperación por correo se verificó con Brevo en T-060.

Desde el 27-nov-2026 la rama de trabajo y de despliegue es `main` (se adelantó
hasta `299e697`, que contenía todo `codex/render-supabase`). Si el panel de
Render todavía apunta a `codex/render-supabase`, cámbialo en **Settings → Build &
Deploy → Branch** a `main`. Auto-Deploy sigue desactivado: tras subir `main` y ver
el flujo Verify de GitHub en verde, lanza **Manual Deploy → Deploy latest commit**
y comprueba `/health` y el catálogo por HTTPS.

## Preparar los servicios gratuitos

1. Crea un proyecto en una organización **Supabase Free**. En Storage crea un
   bucket privado llamado `agroconecta-private-media`.
2. En **Connect → Session pooler**, copia la URI `postgresql://...`. Sustituye
   el marcador de contraseña por la contraseña codificada para URL y añade
   `?sslmode=verify-full` (o `&sslmode=verify-full` si ya contiene parámetros).
3. Conecta solo el repositorio privado **Cukiti/AgroConecta** a Render. Usa
   **Docker**, deja **Root Directory** vacío, elige **Free**, elige la región más
   próxima a Supabase y deja **Auto-Deploy** desactivado. El origen es el
   subdominio de Render que se asigna al servicio.
4. Configura las variables en Render. Los valores secretos se introducen en
   el panel y no forman parte del repositorio.

| Variable                | Valor                                                       |
| ----------------------- | ----------------------------------------------------------- |
| `DATABASE_PROVIDER`     | `supabase`                                                  |
| `DATABASE_URL`          | URI privada del Session pooler con TLS verificado           |
| `SUPABASE_URL`          | Origen del proyecto `https://<ref>.supabase.co`             |
| `SUPABASE_SECRET_KEY`   | Clave del servidor `sb_secret_…` de **Settings → API Keys** |
| `AUTH_CSRF_SECRET`      | Valor aleatorio de al menos 32 bytes, generado en Render    |
| `SHOPPING_DEMO_ENABLED` | `true`                                                      |
| `BREVO_API_KEY`         | Clave de la API de Brevo para el correo transaccional       |
| `SMTP_FROM`             | Correo remitente verificado de Brevo                        |
| `NODE_OPTIONS`          | `--max-old-space-size=320`                                  |

Configura `/health` como ruta de salud. Si la CA de la base no está en las
raíces de Node, copia el certificado que proporciona Supabase a la variable
multilínea `SUPABASE_DB_CA`. El archivo `render.yaml` contiene la misma
configuración para un Blueprint Free. Render aplica sus cuotas según el
[plan Free](https://render.com/docs/free) y [pausa servicios sin método de
pago al agotar transferencia](https://render.com/docs/outbound-bandwidth).
Supabase aplica [sus cuotas del plan Free](https://supabase.com/pricing).

## Activar el correo en Render

La recuperación y los correos de pedidos usan el mismo transporte. Con Brevo
por HTTPS, guarda `BREVO_API_KEY` y el remitente verificado en `SMTP_FROM`.
Aplica el cambio en Render y comprueba la recepción de un enlace con una
cuenta de ensayo.

Si ya tienes una clave SMTP de Brevo, también puedes configurar
`SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=2525`, `SMTP_USER`,
`SMTP_PASSWORD` y `SMTP_FROM`. La aplicación exige TLS para este transporte.
Comprueba la conexión y la recepción desde Render antes de darlo por operativo.
[Puertos admitidos por Brevo](https://help.brevo.com/hc/en-us/articles/10905415650322-Which-SMTP-port-should-I-use-Port-587-465-or-2525) ·
[Restricciones de Render Free](https://render.com/docs/free#other-limitations).

El 24 de noviembre de 2026, la API pública devolvió `DEPENDENCY_UNAVAILABLE`
al solicitar la recuperación. Secret Manager devolvió `BILLING_DISABLED` al
consultar las versiones SMTP del proyecto anterior. La conexión STARTTLS al
puerto 2525 de Brevo se comprobó desde el equipo local.

Se verificó Brevo en Render con la revisión 05ba0f2. Una cuenta temporal
recibió el enlace, cambió la contraseña y comprobó el rechazo de la sesión
anterior y de un segundo uso del enlace. Se retiraron los registros de ensayo.

## Copiar datos y cambiar de URL

1. Compila la API con `npm run db:generate` y `npm run build -w @agroconecta/api`.
   Antes de la copia final, acuerda una ventana breve y pausa las escrituras en
   todas las versiones públicas de Firebase que usan la misma base. Conserva
   el enlace a la versión anterior para recuperación durante la verificación.
2. Con credenciales de aplicación predeterminadas de Google con acceso de
   lectura a Firestore y al bucket de origen, ejecuta la exportación. El
   respaldo contiene datos personales, hashes de contraseña y archivos
   privados. Queda en una carpeta ignorada por Git dentro de `.local`.

   ```powershell
   $env:FIREBASE_PROJECT_ID = 'agroconecta-2026'
   $env:FIREBASE_STORAGE_BUCKET = 'agroconecta-2026-private-media'
   node scripts/migrate-supabase.mjs export
   ```

   Si ya iniciaste sesión con `gcloud`, también puedes pasar un token temporal
   al proceso anterior mediante `AGROCONECTA_GOOGLE_ACCESS_TOKEN`. Borra esa
   variable al terminar y mantén el token fuera de archivos y del historial.

3. Carga `DATABASE_URL`, `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en el entorno
   del proceso local o en un archivo privado dentro de `.local`. Importa en
   el proyecto dedicado antes de abrir el nuevo enlace a usuarios.

   ```powershell
   node --env-file=.local/supabase-migration.env scripts/migrate-supabase.mjs import .local/supabase-backup-XXXXX
   ```

   La importación comprueba los archivos con SHA-256, rechaza un destino con
   datos diferentes y verifica los registros y los archivos cargados. Los
   tokens de sesión y recuperación quedan fuera de la copia.

   Si Spark bloquea la descarga de fotos y el usuario aprueba publicar sin
   ellas, `import-records` importa `documents.json` conservando las referencias.
   Cuando se recupere una copia completa, `restore-media` carga las fotos
   pendientes cuyos registros siguen en uso sin reemplazar los datos nuevos.

4. Despliega la rama probada en Render. Comprueba que `/health` indica
   `supabase`. Verifica portada, acceso con una cuenta existente, catálogo,
   fotos, un pedido simulado, mensajería y recuperación por correo en la URL
   HTTPS nueva. Tras compartir esa URL y comprobar el resultado, desactiva
   la facturación del proyecto anterior si el usuario aprueba el cambio.

`npm run test:supabase` ejecuta la suite de la API del marketplace con un
PostgreSQL local aislado. La comprobación local usa archivos temporales.
La conexión, las fotos privadas y el correo en los proveedores se verifican
en el despliegue nuevo.
