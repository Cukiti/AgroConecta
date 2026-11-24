# T-027 · Lanzadores Windows

2026-11-05. Implementados los tres .cmd de la raíz, scripts/publicar-github.ps1, publicar-principal.ps1, preparar-accesos.ps1 y delivery-common.ps1. scripts/deploy.ps1 conserva su entrada sin argumentos y ahora usa el flujo compartido; ya no publica reglas o índices automáticamente. Guía: docs/actualizar-con-doble-clic.md.

## Verificación

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-delivery.ps1`: salida 0; 44 comprobaciones en t027-delivery.json. Git temporal real con remoto bare local; escenarios de commit, archivo con espacios, sin cambios, commits pendientes, borrado ya preparado, exclusión del generado next-env.d.ts, preservación local, credenciales reconocibles bloqueadas, remoto adelantado y merge pendiente.

Nube, CI, login, HTTP y apertura de URL simulados: snapshot del SHA remoto sin archivos locales, fallo de CI/SHA incorrecto/build/revisión no lista sin cambio de tráfico; digest y revisión concreta, Hosting sin reglas/secretos; preparación de accesos solicita login cuando falta y configura helper Git oficial. Tres .cmd ejecutados con procesos cmd.exe/Windows PowerShell 5.1 reales y scripts de prueba inocuos en carpetas con espacios, desde otro directorio: pausa y salida 7 propagadas. Exclusión por lock y parser PS 5.1 aprobados. Test de fallo nativo opcional comprueba que no se presenta stdout de error como éxito.

## Límites y continuidad

No hubo push, login o despliegue real por verificar esta tarea. Las interacciones de renovación de sesiones requieren que el usuario entre en las páginas oficiales cuando use Preparar accesos. No se prueba instalación real de herramientas ausentes ni se certifica detección universal de secretos. Los logs y repositorios temporales de pruebas están bajo .local, ignorada por Git. El resultado JSON conserva el alcance simulado.

Los cambios existentes de seguimiento, evidencia T-024 y apps/web/next-env.d.ts se conservaron. Los lanzadores están disponibles localmente; el primero puede guardar/subir estos mismos archivos cuando el usuario lo ejecute. Sin cambios de aplicación o datos. Publicación principal actual y su evidencia previa se conservan.

## Ensayo real de los tres lanzadores · 2026-11-05

Preparar accesos terminó con código 0 y comprobó las sesiones existentes. Actualizar y desplegar a github terminó con código 0 y subió 51d0d18d7fe8e9dcbbd5c55e586aa31b585b9cf7. El lanzador principal construyó b8f4300f-5179-45af-8657-ee4d5ee6605d, publicó Hosting y dirigió el 100 % del tráfico a agroconecta-click-51d0d18-384931c3. Ambos flujos de CI del commit estaban aprobados. El carrito permaneció habilitado.

El ensayo real detectó dos fallos. Windows PowerShell agrupaba los resultados CI del PR y push y la comprobación final falló por Get-FileHash no disponible. Se corrigió la selección de la ejecución de push y se sustituyó la comprobación SHA256 por .NET. También se excluyeron los generados del aviso de cambios locales. El selector corregido consultó GitHub real y eligió solo 42108012889. La verificación corregida comprobó la portada canónica y los dos WebP en la revisión activa. Se repitió únicamente esa etapa de lectura. El lanzador original devolvió 1 por la verificación y la publicación sí quedó activa. La suite aislada de los lanzadores pasó 55 comprobaciones, incluyendo PR distinto del push, push pendiente y WebP modificado.
