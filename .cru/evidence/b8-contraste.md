# Contraste del inicio · T-016

2026-11-05, preview HTTPS, código desplegado 8d9697c. Diagnóstico de lectura, sin modificar la aplicación.

Los cuatro incompletos del reporte T-020 correspondían al mismo nodo, una vez por motor: `.hero-tag > span[aria-hidden="true"]`, contenido `●`. Axe indica `nonBmp` («solo caracteres no textuales»), sin infracciones detectadas. Es un marcador decorativo no interactivo junto al texto completo de la etiqueta; no aporta información que dependa de ese color. Se registra la clasificación técnica, sin filtrar/eliminar el nodo de Axe o declarar que el motor lo resolvió automáticamente.

`node scripts/check-home-contrast.mjs` pasó en Edge 156.0.4314.58, Chrome 156.0.8078.80, Firefox Playwright 157 y WebKit Playwright Windows 27.2. Resultado detallado en `b8-contraste.json`, con colores computados, fondo opaco ancestral, tamaño/peso de fuente, ratios y condiciones por motor.

- Inicio 1280×900, movimiento reducido: marca, etiqueta hero, título/énfasis, párrafo, CTA/enlace, títulos/textos de tarjetas, numeración y pie.
- Todas las combinaciones textuales medidas superan su umbral aplicable; mínimo 4,702:1. El CTA también pasa en hover.
- Contorno de foco del CTA: 3 px sólido, 4,211:1 respecto al fondo crema; permanece visible.
- Marcador decorativo confirmado aria-hidden=true, no descendiente de enlace/botón. No se sustituye una decisión de producto por un cambio visual para silenciar el informe.
- Primera invocación del diagnóstico usó browser.newPage, incompatible con la apertura de páginas de Axe; corregida a contexto explícito y repetida correctamente. Esa invocación fallida no cuenta como aprobada.

Esto resuelve técnicamente el incompleto del inicio en las combinaciones comprobadas. No cubre todo el sitio/estados/temas, iconos no textuales, imágenes de usuarios, zoom/dispositivos reales o conformidad WCAG global. No sustituye la revisión visual del usuario ni la revisión ajena/aceptación exigidas por la DoD.

El usuario canceló la propuesta de crear administradores desde el panel antes de implementarla. Git estaba limpio al retomar; solo se habían leído archivos. No se añadió ruta, formulario, cuenta, correo o permiso. El mecanismo administrativo existente se conserva.
