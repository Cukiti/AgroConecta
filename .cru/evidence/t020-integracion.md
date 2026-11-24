# T-020 · Árbol e iconos integrados localmente

2026-11-05, America/Santo_Domingo. Petición `$real-use siguiente` tras entregar T-019; se continúa la dirección visual, conservando T-016 y su revisión humana pendiente. No hubo despliegue o publicación.

## Implementación

- `PixelIcon`, `PixelButton`, `PixelLink`, `BrandTree`, `pixel.css` y mapa tipado del kit. PNG estático SSR con atlas diferido; el atlas se revela solo tras carga correcta. Error de atlas conserva PNG/texto. Nombre accesible/handlers/href, foco y comportamiento nativo de controles se conservan. Sprites aria-hidden y alt vacío; no añaden paradas de Tab.
- 77 puntos de uso de botones/enlaces decorados, más emblema, ficha de producto y etiquetas de archivos. Auditoría de fuente `t020-controles.json`: 78 entradas contando la definición HTML interna de PixelButton; no equivale a 78 controles simultáneos o todas las combinaciones de roles renderizadas.
- Cobertura en cabecera/inicio/cuenta/autenticación/recuperación/perfil/editor/listas/administración/catálogos/detalle. Selects e inputs/confirmaciones nativos conservados. Acción administrativa contextual y resultado confirmado muestran aprobar/rechazar/suspender correctamente; la selección no se presenta como una transición ya aplicada.
- Guardado y subida con estados independientes. La carga privada no marca el producto como guardado. Nueva edición reinicia el indicador de guardado; éxito tras respuesta válida, conflicto real produce estado error. Deshabilitado por paginación no implica espera. Las actualizaciones automáticas de catálogo no reinician animaciones.
- Árbol completo desde SSR, madera/raíces fijas, reserva de espacio y PNG de escritorio/móvil mediante picture. Brisa una vez por pestaña de navegación y al hover de la zona, sin crecimiento; no cubre el menú/título. Movimiento reducido y pestaña oculta detienen/evitan efectos. JS ausente mantiene árbol estático y enlaces.
- Sin librerías/dependencias nuevas. `assets:pixel` copia solo 116 PNG de runtime desde las exportaciones y genera el mapa TS; comparación binaria de los 116 archivos con fuentes aprobada. No se copian originales/referencias al directorio público.

## Comprobación

- `npm run typecheck`: salida 0; `npm run lint`: salida 0. Build API/web de la ejecución integrada final: salida 0, incluido chequeo TS final. Node/PowerShell de generación se conservan; no se aplican migraciones.
- Primera integración: Edge/Chrome/Firefox pasaron; WebKit terminó los flujos pero produjo errores de acceso al precargar rutas RSC. Resultado fallido conservado en `t020-prefetch-webkit.json`, no contado como aprobado. Documentación local Next 16.4.5 confirma prefetch=false para viewport/hover; desactivado en enlaces decorados. Sin filtrar errores para ocultar el fallo.
- Segunda `npm run test:integration`: salida 0, cuatro escenarios y su contenedor aprobados: Edge 156.0.4314.58, Chrome 156.0.8078.80, Firefox Playwright 157 y WebKit Windows 27.2. 100 checks registrados y 32 auditorías axe sin infracciones detectadas; cuatro incompletos color-contrast del inicio, pendientes de revisión manual. B7 conserva sus resultados históricos (incluidos sus incompletos), no se declara WCAG/Safari/dispositivo real completo.
- Servidor completo Next/Nest, Firestore demo y SMTP RAM: registro cliente/productor, perfil, carga privada/producto, aprobación, catálogo/detalle, inventario/selección, editores concurrentes/conflicto, suspensión, permisos y recuperación/reingreso reales en el entorno aislado. Nuevos checks confirman botones con iconos, save success tras guardar perfil, save idle después de cargar imágenes y save error ante conflicto. Nunca se usan correo, contraseña o datos del administrador real.
- `node scripts/test-pixel-web.mjs`: salida 0. Next compilado temporal sin API, solo checks de UI/recursos: inicio descarga inicialmente recursos de inicio (no kit administrativo); atlas bajo foco, frames 32 px; 360/768/1280 sin overflow/solapamiento árbol-título y PNG correcto de cada viewport; zoom CSS 200 % sin overflow. No equivale a prueba de zoom nativo de todos los navegadores.
- Contexto reduced-motion sin descargas de atlas; fallo de atlas inyectado preserva PNG y enlace nombrado; contexto JavaScript deshabilitado conserva árbol/PNG/textos/enlaces. La primera aserción de tamaño de atlas esperaba 832 px por error; producers usa siete frames (224 px a 32 px). Se corrigió el ensayo y se repitió, sin alterar el sprite para satisfacerlo.
- Capturas públicas nuevas `t020-home-360.png`, `t020-home-768.png`, `t020-home-1280.png`, inspeccionadas para encuadre. Son comprobación técnica propia, no aprobación estética del usuario. Sin Cowork.

## Conservación y límites

Word SHA256 `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B` intacto. Sin cambios en schema/migraciones, .env, datos/roles reales, SMTP, secretos, Firebase, repositorio remoto o revisiones de Hosting. No commit/push/CI remota en este bloque. El preview B8 y la web viva conservan sus versiones anteriores; estas modificaciones son locales.

Queda la revisión visual del usuario (incluidas otras pantallas/roles/estados), contraste incompleto, Safari/dispositivos/versiones y brechas de B7/B8. Auditoría de fuente cubre todos los botones y rutas compartidas; las pruebas funcionales cubren los recorridos registrados, no todas las combinaciones posibles de estados. No se acredita SLA, rendimiento de producción o aprobación de la DoD por agregar arte.

T-020 completa integración técnica y comprobaciones dentro de ese alcance. T-016/B8 continúa pendiente de revisión ajena/aceptación y entrega humana.
