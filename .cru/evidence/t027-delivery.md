# T-027 · Lanzadores Windows

2026-11-05. Implementados los tres .cmd de la raíz, scripts/publicar-github.ps1, publicar-principal.ps1, preparar-accesos.ps1 y delivery-common.ps1. scripts/deploy.ps1 conserva su entrada sin argumentos y ahora usa el flujo compartido; ya no publica reglas o índices automáticamente. Guía: docs/actualizar-con-doble-clic.md.

## Verificación

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-delivery.ps1`: salida 0; 44 comprobaciones en t027-delivery.json. Git temporal real con remoto bare local; escenarios de commit, archivo con espacios, sin cambios, commits pendientes, borrado ya preparado, exclusión del generado next-env.d.ts, preservación local, credenciales reconocibles bloqueadas, remoto adelantado y merge pendiente.

Nube, CI, login, HTTP y apertura de URL simulados: snapshot del SHA remoto sin archivos locales, fallo de CI/SHA incorrecto/build/revisión no lista sin cambio de tráfico; digest y revisión concreta, Hosting sin reglas/secretos; preparación de accesos solicita login cuando falta y configura helper Git oficial. Tres .cmd ejecutados con procesos cmd.exe/Windows PowerShell 5.1 reales y scripts de prueba inocuos en carpetas con espacios, desde otro directorio: pausa y salida 7 propagadas. Exclusión por lock y parser PS 5.1 aprobados. Test de fallo nativo opcional comprueba que no se presenta stdout de error como éxito.

## Límites y continuidad

No hubo push, login o despliegue real por verificar esta tarea. Las interacciones de renovación de sesiones requieren que el usuario entre en las páginas oficiales cuando use Preparar accesos. No se prueba instalación real de herramientas ausentes ni se certifica detección universal de secretos. Los logs y repositorios temporales de pruebas están bajo .local, ignorada por Git. El resultado JSON conserva el alcance simulado.

Los cambios existentes de seguimiento, evidencia T-024 y apps/web/next-env.d.ts se conservaron. Los lanzadores están disponibles localmente; el primero puede guardar/subir estos mismos archivos cuando el usuario lo ejecute. Sin cambios de aplicación o datos. Publicación principal actual y su evidencia previa se conservan.
