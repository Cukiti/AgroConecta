# Retomar la mejora premium de AgroConecta

Al cierre del 28 de noviembre de 2026, la rama local `main` queda en `dd28193`, seis commits por delante de `origin/main` (`c3c9cab`). Los prompts 0–5 están implementados, probados y confirmados localmente. La aceptación de producto está pendiente. El informe tiene las rutas, observaciones directas, capturas y pruebas. [Informe](informe.md)

| Bloque | Commit local |
| --- | --- |
| 0 · Base | `58e70af` |
| 1 · Sistema visual | `9ba4f40` |
| 2 · Navegación | `6c4b2ac` |
| 3 · Inicio | `fda3d92` |
| 4 · Catálogo | `6507e1a` |
| 5 · Ficha | `dd28193` |

## Primer paso

Implementar el Prompt 6. La referencia anterior ya está en `prompt-06/`. Son 15 capturas comparables en Edge. El directorio y el perfil de Finca Los Cocos se abrieron personalmente como visitante en el navegador integrado a 375 px. [Medidas y nombres de capturas](prompt-06/antes.json)

- Rediseñar `/productores` con filtros de nombre y provincia, tarjetas de finca y estado discreto de actualización. Consultar ambos proveedores de persistencia antes de ampliar el contrato de listado. El directorio y el perfil viven en `apps/web/app/components/public-catalog.tsx`.
- Rediseñar `/productores/[id]` con portada, avatar, sello, contacto público y pestañas. El chat disponible corresponde a pedidos existentes. `/customer/messages` expone `counterpartId` y `closed` para mostrar el acceso solo si hay conversación aplicable.
- Conservar la ruta de vuelta desde los productos de una finca, incluso si se retira el producto durante la visita. La validación de `volver` en `apps/web/app/lib/catalog-query.ts` actualmente solo admite el catálogo general. Si se amplía, validar una ruta interna de finca con UUID.
- Repetir personalmente el recorrido en el navegador integrado visible. Generar el después con el mismo guion de Edge e inspeccionar las pantallas compartidas. Después de verificar y confirmar el Prompt 6, continuar por orden con 7–13. El Prompt 7 debe probar la edición directa de cantidad en el **carrito** antes de «Revisar compra», además del recorrido de compra directa que ya pasó en el Prompt 5.

## Entorno local recuperable

Al cierre `/health` devolvió `status: ok` y `database: ok`. La aplicación escucha en `http://127.0.0.1:4173`, el emulador en 8188 y el buzón local en 8025. La pestaña integrada quedó abierta en Finca Los Cocos. Si los procesos sobreviven, se puede retomar desde esa pestaña. Si se detienen, abrir terminales de PowerShell desde la raíz del repositorio.

**Terminal de Firestore**

```powershell
$qaLocal = Join-Path $env:LOCALAPPDATA 'AgroConecta/qa-premium-20261128'
$qaFirestore = Join-Path $qaLocal 'firestore-170606'
npm exec --yes --package=node@24 -- firebase emulators:start --only firestore --project demo-agroconecta-premium --import $qaFirestore
```

El export contiene únicamente los datos locales de prueba. La carpeta `media` junto al export contiene las imágenes locales de los fixtures. Para guardar nuevos datos al cierre, exportar a una carpeta nueva. Para B7 usar una instancia limpia en un puerto distinto. El ensayo crea sus propias cuentas y artículos.

**Terminal del servidor**

```powershell
$qaLocal = Join-Path $env:LOCALAPPDATA 'AgroConecta/qa-premium-20261128'
$env:NEXT_PUBLIC_API_URL = ''
$env:NODE_ENV = 'test'
$env:PORT = '4173'
$env:WEB_ORIGIN = 'http://127.0.0.1:4173'
$env:DATABASE_PROVIDER = 'firestore'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8188'
$env:FIREBASE_PROJECT_ID = 'demo-agroconecta-premium'
$env:FIREBASE_MEDIA_LOCAL_DIRECTORY = Join-Path $qaLocal 'media'
$env:SHOPPING_DEMO_ENABLED = 'true'
$env:AUTH_COOKIE_NAME = '__session'
$env:AUTH_CSRF_SECRET = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:AGRO_UI_PREVIEW = 'local'
$env:BREVO_API_KEY = ''
$env:SMTP_HOST = '127.0.0.1'
$env:SMTP_PORT = '1025'
$env:SMTP_FROM = 'recuperacion@example.test'
$env:SMTP_USER = ''
$env:SMTP_PASSWORD = ''
npm exec --yes --package=node@24 -- npm run build
if ($LASTEXITCODE -eq 0) { npm exec --yes --package=node@24 -- node scripts/serve-production.cjs }
```

El buzón de recuperación se inicia con `npm exec --yes --package=node@24 -- npm run mail:inbox` en otra terminal. Para las capturas posteriores del Prompt 6, usar `node (Join-Path $qaLocal 'prompt-6-edge.cjs') despues`. Antes de B6 y pixel art, asignar `AGRO_REALTIME_EVIDENCE_DIR` y `AGRO_PIXEL_EVIDENCE_DIR` al directorio actual de QA para evitar sobreescribir evidencia histórica.

## Datos y archivos de trabajo

- El Conuco, La Vega · `/productores/d0d48549-b37e-4978-8b0a-05e4c29a67a7`. Tiene plátano de RD$1,500, varias galerías y tres reseñas ficticias en la ficha de plátano.
- Los Cocos, Santiago · `/productores/d1f80e46-a70f-4213-8384-902492d47144`. Perfil sin foto y sin descripción, con aguacate de RD$80.
- Usuarios de ensayo · `cliente.premium2@example.test`, `productor.premium2@example.test`, `admin.premium2@example.test` y `finca.premium2@example.test`. La frase común del entorno ficticio es `Ensayo AgroConecta Premium 2026`.
- Los archivos preexistentes `apps/web/next-env.d.ts`, `docs/prompts/mejora-visual-premium.md`, `docs/prompts/ejecutar-mejoras-premium.txt` y `docs/qa/2026-11-27/` siguen fuera de los commits del rediseño. `next build` puede regenerar `next-env.d.ts`. Preservar sus imports previos de `./.next/dev/types/` y dejar el archivo fuera del índice.
- Las modificaciones de traspaso y las referencias del Prompt 6 están en el directorio de trabajo. El código del Prompt 6 aún no se editó. No hay autorización para editar Render, hacer push, abrir archivos de claves ni limpiar ramas o worktrees.

## Prompt para pegar en la siguiente sesión

> Continúa la mejora premium de AgroConecta desde el Prompt 6. Lee primero `docs/qa/2026-11-28/reanudar.md`, `docs/qa/2026-11-28/informe.md`, `.cru/TASKS.md` y la especificación completa `docs/prompts/mejora-visual-premium.md`. Conserva la evidencia anterior. Trabaja en la carpeta real y en `main`, usa el navegador integrado visible personalmente y guarda evidencia de Edge con los anchos y estados pedidos. Haz un commit local por bloque verificado y sigue en orden hasta el Prompt 13. Preserva mis cambios. No uses Cowork, no hagas push, despliegues ni cambios en Render, no crees ramas o worktrees y no abras archivos de claves. La aceptación final me corresponde.
