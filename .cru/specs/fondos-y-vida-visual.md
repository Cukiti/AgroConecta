# Fondos y ambiente visual · T-022

2026-11-05 · Real Use spec. Relacionada: T-023, corrección administrativa expresamente solicitada en la misma petición.

**Elección vigente (2026-11-05): B · Valle al amanecer.** El usuario cambia su elección y solicita `$real-use siguiente`; T-024 integra B en el inicio. La elección anterior A se conserva como historia en D-028. No se interpreta esta continuación como publicación automática.

## Objetivo y alcance

Dar más vida al inicio y explorar un fondo agrícola que acompañe el árbol V3 y el kit pixel art. Entrega de esta fase: tres imágenes generadas, recomendación y reglas observables para futura integración. La corrección de bugs sí se implementa por petición expresa; la elección de un fondo no se presupone ni se activa durante la especificación.

Se mantienen identidad, textos, acciones, jerarquía, sesiones y datos existentes. Sin nueva cuenta administrativa interactiva, carrito/pagos/chat, cambios de roles o reactivación de funciones canceladas. T-016/B8 y aceptación humana permanecen separados.

## Opciones generadas

Las tres imágenes son fondos sin texto o interfaz, creados con image_gen integrado (no CLI ni Aseprite). Originales 1672×941, PNG; no son pixel art editable por capas. Árbol/iconos sí conservan sus fuentes Aseprite. Prompt exacto, herramienta y propósito guardados en `design/backgrounds/prompts.json`.

| Opción | Archivo | Efecto y uso propuesto | Límite a revisar |
| --- | --- | --- | --- |
| A · Jardín en los márgenes | `design/backgrounds/a-jardin-margenes.png` | Papel marfil y cultivo en bordes/esquinas; centro despejado, cálido y agrícola. Recomendación principal para acompañar al árbol sin competir con él | Las hojas superiores deben quedar fuera de textos/cabecera; el borde inferior no debe repetirse como mosaico |
| B · Valle agrícola al amanecer | `design/backgrounds/b-valle-amanecer.png` | Paisaje con profundidad, cultivos y luz cálida; mayor sensación de lugar. Adecuado como portada o franja inferior del inicio | Mantener el paisaje bajo los textos o cubrirlo con una superficie opaca; su detalle/color no debe reducir contraste |
| C · Papel con trazos de cultivo | `design/backgrounds/c-papel-surcos.png` | Textura cálida y trazos agrícolas discretos; alternativa sobria para superficies exteriores a formularios | El árbol de línea del margen es secundario: neutralizarlo/evitarlo cerca de la marca al adaptar la composición; no duplicar un punto focal |

Pesos originales: A 1.900.684 bytes, B 1.618.777 bytes y C 2.024.379 bytes. Son conceptos de revisión, no recursos optimizados para publicar. La recomendación inicial A fue posteriormente elegida por el usuario mientras se corregía T-023; B/C se conservan como alternativas exploradas.

## Composición propuesta

- Aplicar la opción elegida primero al inicio `/`, manteniendo el árbol V3 como figura principal. Cabecera y contenido legibles desde el primer render.
- Usar capas: color base marfil, fondo ornamental con intensidad moderada y contenido. Decoración sin eventos de puntero, sin foco y oculta del árbol accesible. El área clicable de los controles no cambia.
- Formularios, administración y tarjetas mantienen fondos opacos. El paisaje no queda detrás de texto de validación, tablas, selectores, imágenes de producto o cifras de inventario.
- En móvil no reducir una ilustración panorámica completa hasta hacer ruido: usar recorte/variante de margen propia, proteger título/CTA y conservar área libre. A 360 px sin scroll horizontal; árbol compacto ya disponible.
- Las imágenes generadas no reemplazan el árbol, emblema o sprites aprobados. No se incrustan capturas de interfaz o texto dentro del bitmap.
- Evitar background-attachment fixed y parallax por defecto. Al hacer scroll, fondo estable; sin grandes desplazamientos o destellos.

## Dar vida sin saturar

Mantener brisa breve existente del árbol y gestos de botones sobre foco/hover. Como recomendación futura, una transición corta de aparición del contenido (120–180 ms) y elevación/sombra leve en CTA/tarjetas, con reserva de espacio y sin retrasar interacción. No animar cada actualización automática de inventario.

El fondo de esta fase es estático. Si posteriormente se pide ambiente continuo (nubes/luz/hojas), será ornamental, discreto, pausado en pestaña oculta y suprimido con prefers-reduced-motion; disponer de pausa si se añade movimiento continuo de más de cinco segundos. No hay audio automático.

## Recursos, accesibilidad y comprobación

Tras elección e instrucción de integración:

1. Preparar versión de escritorio/móvil y formato WebP/AVIF o equivalente con fallback, inspeccionando calidad. Objetivo técnico propuesto: fondo usado en móvil <=120 KiB y escritorio <=250 KiB; medir el resultado real. No enviar tres propuestas u originales PNG de ~2 MB al cliente.
2. Medir contraste con el fondo final, no asumir que un centro claro lo garantiza. Texto normal >=4,5:1, grande >=3:1 y foco visible. Mantener panel opaco cuando el fondo no permita contraste estable.
3. Comprobar a 360/768/1280, zoom, carga lenta, imagen bloqueada y JS ausente; el color base y contenido funcionan incluso sin imagen. Sin saltos de layout, controles tapados o descargas de variantes no usadas.
4. Revisión visual del usuario sin Cowork, separada de capturas/checks técnicos. No considerar aprobada una textura por generar o compilar una imagen.

## Bugs administrativos, alcance paralelo autorizado

El usuario solicita expresamente resolver Revisar → Usuarios → Productores → Revisar y otros bugs encontrados. T-023 limita la revisión a navegación administrativa y comportamientos relacionados verificables, sin prometer ausencia de todos los bugs del proyecto.

Causa reproducida: las secciones solo cambiaban estado local mientras la URL seguía siendo la del productor. Usuarios borraba `selected`; volver a ese mismo href no remontaba el panel. El filtro también podía borrar la selección dejando el mismo href. La corrección usa navegación real entre `/admin/usuarios` y `/admin/productores`, estado de revisión reinicializado por ruta y selección explícita en la activación normal del enlace Revisar. No se altera el click modificado para abrir otra pestaña.

Verificación prevista: reproducir fallo antes del arreglo, repetir secuencia, filtrar/reabrir por teclado, comprobar URL y Atrás/Adelante, mantener permisos/CSRF y moderación. Ensayos sobre Firestore demo/SMTP RAM, sin cuentas reales; evidencia de T-023 independiente de B7/T-020 históricos.

## Continuidad

T-022 completó la propuesta y T-023 entregó la corrección comprobada. T-024 integra B localmente: WebP escritorio 1600×900 (73.120 bytes) y móvil 800×800 (27.178 bytes), recortado desde la zona inferior central. Paisaje estático en la portada, árbol existente y panel opaco para texto/acciones; no se añade animación al fondo. No se altera administración ni formularios. Comprobaciones y capturas: evidence/t024-fondo.md; revisión estética del usuario pendiente. La publicación sigue siendo una entrega separada.
