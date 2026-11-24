# Actualización con doble clic · T-026

2026-11-05 · Real Use spec. Alcance: facilitar la entrega del prototipo Windows existente. Esta operación especifica; T-027 implementará los lanzadores.

## Resultado y archivos previstos

Tres archivos .cmd en la raíz, ejecutables por doble clic sin compilar un .exe:

1. `Actualizar y desplegar a github.cmd`: guardar cambios en un commit y subirlos al repositorio GitHub.
2. `Actualizar pagina principal.cmd`: construir y publicar el último commit de la rama configurada en https://agroconecta-2026.web.app.
3. `Preparar accesos.cmd`: comprobar herramientas y abrir el inicio de sesión necesario la primera vez o cuando caduque el acceso.

Lógica PowerShell en scripts/publicar-github.ps1, scripts/publicar-principal.ps1 y scripts/preparar-accesos.ps1; documentación breve en docs/actualizar-con-doble-clic.md. Reutilizar/adaptar scripts/deploy.ps1 sin romper su uso existente. Nombres ASCII en scripts internos; nombre del primer lanzador conservado tal como lo solicita el usuario. No instalar compilador ni empaquetar un binario opaco.

## Orden de uso

- Primera vez en este equipo: Preparar accesos. En usos posteriores solo si el programa indica que falta acceso.
- Tras editar archivos: guardar en el editor y ejecutar Actualizar y desplegar a github.
- Para que los visitantes vean esos cambios: ejecutar Actualizar pagina principal.
- El segundo incorpora espera de CI, construcción, despliegue, comprobación HTTP y apertura del enlace final. No se necesita ejecutar npm run dev, arrancar PostgreSQL, iniciar emuladores o compilar manualmente antes. La construcción ocurre en Cloud Build usando Dockerfile.
- Commit/push no publica automáticamente la web. Publicar la web no guarda cambios locales nuevos: utiliza exactamente el commit remoto indicado en pantalla. Mostrar aviso si existen ediciones locales no incluidas; nunca ocultarlas o borrarlas.

## Requisitos y accesos

Git, GitHub CLI (gh), Google Cloud CLI (gcloud), Node/npm compatibles con package.json y Firebase CLI fijada por el lockfile del proyecto. No asumir que npm exec puede descargar una versión desconocida silenciosamente. Resolver dependencias de Firebase desde una instalación controlada; npm ci si hace falta, dentro de un entorno de entrega aislado.

Preparar accesos comprueba disponibilidad/versiones, repo/branch y acceso al proyecto. Usa login oficial con navegador para gh/gcloud/Firebase solo si falta; identidad Git se pide únicamente si no existe. Credenciales y verificación pertenecen al usuario y al almacén de cada herramienta, nunca a archivos versionados. Herramienta ausente: explicar cómo instalar desde su fuente oficial y permitir reintentar, sin instalar programas elevados silenciosamente. No crear cuentas, proyectos, servicios o credenciales persistentes nuevas.

Destinos explícitos: repo Cukiti/AgroConecta; rama inicial feature/entrega-sprint-1; proyecto agroconecta-2026; región us-east1; Artifact Registry agroconecta/app; Cloud Run agroconecta; URL principal https://agroconecta-2026.web.app. No depender del proyecto global activo de gcloud (se observó otro proyecto configurado). Rechazar remotos/ramas inesperados indicando el motivo; cambio de destino es configuración explícita, no autodetección de cualquier rama. No merge automático de PR/develop.

## Guardar en GitHub

- Resolver la raíz desde el propio lanzador, aunque se abra desde otra carpeta; admitir espacios. Ventana visible con pasos y resultado, pausa final y código de salida coherente.
- Comprobar repo, remoto, rama, login y operaciones Git en curso/conflictos. Bloquear ejecuciones simultáneas del flujo de entrega.
- Preparar modificaciones, archivos nuevos y eliminaciones del proyecto respetando .gitignore y comprobando también archivos ya rastreados. Excluir artefactos generados locales como apps/web/next-env.d.ts, caches, logs y credenciales; no revertirlos. Permitir .env.example sin valores privados. Detenerse si candidatos contienen archivos privados conocidos o patrones de claves verificables; no prometer detección universal de secretos.
- Mostrar resumen de archivos. Mensaje automático descriptivo con fecha/hora local; argumento opcional para mensaje personalizado, sin exigir escribir uno para el doble clic normal. Ejecutar commit solo si hay cambios preparados; nunca commit vacío. Cambios previamente preparados forman parte del resumen y el filtrado.
- Conservar commits existentes y hacer push normal a la rama configurada. Sin cambios locales pero commits pendientes: subirlos. Sin cambios ni commits pendientes: informar que ya está actualizado.
- Nunca force push, reset, stash, rebase o resolución de conflictos automática. Si la rama remota avanzó, parar y explicar que hay que conciliar cambios; no sobrescribir trabajo.
- Mostrar SHA/URL y aclarar que la web se actualiza con el segundo lanzador. Errores de red/login se presentan sin perder commits; reintento no crea duplicados.

## Publicar la página principal

- Capturar al inicio un SHA remoto concreto de la rama configurada. Descargar ese snapshot a una carpeta temporal aislada bajo .local (ignorada), sin subir archivos sueltos del workspace. Cambios locales posteriores quedan fuera. No reconstruir con .env locales o credenciales.
- Consultar el workflow real .github/workflows/ci.yml (Verify) para ese SHA y rama, y esperar su ejecución de push; PR puede tener otra ejecución. Espera visible con límite y posibilidad de cancelar. Fallo, cancelación, ausencia de ejecución o timeout no autorizan desplegar ni saltar comprobaciones. Los commits exclusivamente documentales con [skip ci] pueden reutilizar una ejecución anterior solo si se comprueba que todo el árbol relevante para construir/desplegar es idéntico; en otro caso informar el bloqueo o disparar workflow_dispatch para el SHA/rama aún coincidente y verificar el headSha resultante.
- Construir imagen con tag único que identifique el commit y resolver digest inmutable tras SUCCESS. No atribuir éxito por haber iniciado Cloud Build.
- Capturar revisión/imagen/tráfico actuales para diagnóstico. Desplegar imagen por digest, conservar configuración SMTP/secretos/identidad/permisos/límites, fijar WEB_ORIGIN principal y AUTH_COOKIE_NAME existente. Crear revisión sin tráfico inicialmente; comprobar que esté lista antes de dirigir tráfico a la revisión concreta, sin confundirla con otra revisión concurrente.
- Mantener el rewrite de Hosting al servicio principal; desplegar solo Hosting si lo requiere el snapshot. No publicar reglas Firestore/Storage, índices, migraciones o catálogo automáticamente. Las reglas se gestionan como cambios explícitos separados. No cambiar preview ni sus secretos.
- Comprobar HTTP principal y recursos de la entrega, registrar SHA/digest/revisión/resultado; abrir la URL solo al éxito. Si falla, mostrar en qué etapa y estado real del tráfico; no anunciar éxito ni iniciar bucle de despliegue/rollback. Preservar la revisión previa y mostrar datos para recuperación.
- Log sin secretos en .local/deploy con fecha; ningún log de credenciales o valores de Secret Manager. Cancelación durante un servicio remoto puede dejar trabajo en marcha: explicar cómo consultar su estado y no lanzar otro automáticamente.

## Interacción y límites

Doble clic es la acción explícita para guardar/publicar en el destino rotulado. Flujo normal automático, sin confirmaciones repetidas de infraestructura. Mostrar progreso y errores comprensibles; la ventana permanece abierta al terminar. No modificar políticas globales de PowerShell o requerir ejecutar como administrador; si el lanzador necesita una opción de ejecución, limitarla a su proceso.

No hace falta un cuarto lanzador para preparar build/base de datos: esos pasos se integran donde corresponda. No lanzar suite local completa duplicada antes de la CI. Iniciar servidor local para ver cambios sería una utilidad distinta, fuera del objetivo actual. No ampliar módulos de negocio ni declarar terminada la DoD por disponer de despliegue automático.

## Verificación de implementación futura

Ensayar los flujos de Git en repositorio temporal con remoto local: commit, sin cambios, commits pendientes, archivos eliminados, rechazo de push remoto avanzado, conflictos, fallos y exclusiones. Simular CLI/cloud para verificar secuencia y corte ante error sin publicar recursos por probar. Comprobar que el snapshot coincide con el SHA elegido, que reglas/secretos no se despliegan, que CI de otro SHA no vale y que no se cambia tráfico antes de estar lista la revisión concreta. Verificar lanzadores desde rutas con espacios, pausa/código de error y no alteración de cambios locales. Una publicación real adicional solo se hará cuando se solicite usar el flujo o esté autorizada como parte de la implementación; la simulación no se registra como despliegue real.

## Tareas

- T-026 [x]: especificación y orden de uso, lectura de scripts/configuración actuales y trazabilidad; sin crear ejecutables.
- T-027 [ ]: implementar tres lanzadores, lógica, guía y verificación aislada según esta especificación. Depende de T-026. No requiere nuevas decisiones de producto para empezar; los nombres secundarios y mensaje automático son elecciones de implementación recomendadas.

## Estado posterior · T-027

Implementada el 2026-11-05: tres .cmd en raíz y guía docs/actualizar-con-doble-clic.md. Verificación y límites en evidence/t027-delivery.md; 44 checks aprobados, nube/login simulados. La lista anterior de tareas corresponde a la planificación inicial; T-027 ahora está completa técnicamente, sin nueva publicación por probar.
