# Actualizar AgroConecta desde Windows

> **Obsoleto.** Estos lanzadores publican en Firebase/Cloud Run
> (`agroconecta-2026.web.app`), que está retirado y sin facturación. La
> publicación actual es Render desde `main`; sigue
> [docs/render-supabase.md](render-supabase.md).

Los tres archivos están en la raíz del proyecto. Ábrelos con doble clic. Se abre una ventana con el progreso, que permanece abierta al terminar. No hace falta ejecutar como administrador.

## Primera vez o acceso caducado

Abre **Preparar accesos.cmd**. Comprueba Git, GitHub CLI, Google Cloud CLI y Node.js 24.11 o posterior de la serie 24. Si falta una herramienta, muestra su página oficial de instalación. Instálala y vuelve a abrir el archivo.

El programa abre los inicios de sesión necesarios en el navegador y comprueba el acceso a Cukiti/AgroConecta y agroconecta-2026. Escribe contraseñas/códigos solo en las páginas oficiales. Si falta tu nombre/correo Git, se solicita una vez y se guarda en este repositorio. Firebase CLI se prepara automáticamente con la versión del lockfile, en `.local/deploy/firebase-tools`.

## Cada vez que cambies la aplicación

1. Guarda los archivos en el editor.
2. Abre **Actualizar y desplegar a github.cmd**. Guarda los cambios en un commit con fecha/hora y los sube a `feature/entrega-sprint-1`. Muestra la URL del commit. Si ya está actualizado, lo indica. No modifica el enlace público.
3. Abre **Actualizar pagina principal.cmd**. Captura el último commit remoto, espera que GitHub Actions lo apruebe, construye en Google Cloud, publica y comprueba la URL principal sin parámetros y la política de caché de la portada. Al terminar correctamente abre **https://agroconecta-2026.web.app**.

La publicación puede tardar varios minutos y utiliza los servicios con facturación ya configurados. Si GitHub no tiene una comprobación para el commit, solicita el workflow Verify. Si falla o no termina en 25 minutos, se detiene.

No necesitas iniciar el servidor local, PostgreSQL, emuladores ni ejecutar build antes. El segundo archivo publica el código guardado en GitHub; si editaste algo después de subirlo, vuelve a ejecutar primero el archivo de GitHub. Un aviso indica que quedan cambios locales fuera de la entrega.

## Si algo falla

Lee el mensaje final. Los registros de pasos están en `.local/deploy/`, ignorados por Git. El archivo `previous.json` de cada entrega conserva la revisión y el tráfico anteriores; `result.json` identifica una publicación comprobada. No se guardan contraseñas o valores de secretos en esos registros.

- **Falta una herramienta/acceso:** ejecuta Preparar accesos; si el error es de permisos, la cuenta debe tener acceso al proyecto/repositorio.
- **Otra rama/remoto o conflictos:** vuelve a la rama de trabajo configurada y resuelve el estado de Git antes de reintentar. El programa no fuerza push ni resuelve conflictos.
- **Archivo privado/posible credencial:** revisa y excluye ese archivo. La detección cubre nombres privados y patrones reconocibles, no todas las formas posibles de secreto. Revisa los archivos que vas a guardar.
- **Fallo CI/build:** consulta GitHub Actions o el ID de Cloud Build mostrado. La web anterior sigue funcionando si no se llegó a activar tráfico.
- **Fallo después de activar tráfico:** la nueva revisión puede estar ya publicada aunque falte la comprobación final. Consulta el estado antes de repetir; la ventana indica los pasos alcanzados. No se hace rollback automático.
- **Cancelaste:** una construcción/despliegue remoto puede seguir activo. Comprueba su estado antes de volver a iniciar. Mientras un lanzador trabaja, otro no puede iniciar una entrega en esta carpeta.

Los archivos generados (`next-env.d.ts`, caches, etc.) no se incluyen en commits nuevos; sus cambios locales se conservan. Las eliminaciones de archivos del proyecto sí forman parte del commit. Los cambios ya preparados en Git también se incluyen en el resumen y filtrado. No dejes ediciones a medio guardar mientras se ejecuta el guardado.

Estos programas actualizan el código y Hosting. Las reglas, índices y operaciones sobre datos se gestionan por separado. No se cambian secretos, cuentas o configuración de correo.

## Uso opcional desde PowerShell

Para un mensaje personalizado: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/publicar-github.ps1 -Message "Describe tu cambio"`. La opción de ejecución se aplica solo a ese proceso. `scripts/deploy.ps1` es la entrada manual al mismo flujo de publicación principal.

Destinos definidos en `scripts/delivery-common.ps1`; no dependen del proyecto global activo de gcloud. Si en el futuro se cambia de rama o proyecto, hay que actualizar conscientemente esa configuración.
