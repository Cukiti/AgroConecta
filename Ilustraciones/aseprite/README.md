# Muestra pixel art · T-018

## Kit completo vigente · T-019

El usuario aceptó el árbol V3 y autorizó continuar. El nuevo [kit de 28 familias](kit/README.md) contiene 56 variantes para fondo claro/verde, originales Aseprite, estados y árbol móvil; [catálogo interactivo](kit/review/index.html). Esos iconos sustituyen las muestras iniciales para la futura integración, aunque las muestras se conservan. Revisión estética del kit nuevo pendiente; aceptación de V3 comunicada por el usuario. Todavía no integrado en la web.

## Revisión vigente · V3 del árbol

Nueva petición de refinar tronco/sombras: original activo [tree-corner-v3.aseprite](tree-corner-v3.aseprite). Tronco más ancho y curvo, raíces en varias direcciones, planos de luz de la madera, nudo y vetas; sombra de contacto bajo la copa y sombra semitransparente al suelo. Se reducen acentos del follaje y se profundiza la sombra inferior. Árbol completo y fijo desde el inicio; solo brisa en hojas.

192×160, 13 frames (idle 1, breeze 2–13), cuatro capas editables: Sombra-suelo, Tronco-raices, Copa-sombras y Hojas-luz; paleta propia de 23 colores, incluidos tres tonos con alpha para suelo. Exportaciones/visor/manifest activos actualizados. GIF de revisión puede simplificar el alpha de las sombras; PNG/atlas son los recursos con transparencia completa. V2 preservada en archive/v2, V1 en archive/v1.

verify.py y visor Edge local comprobados; raíz/tronco inferior idénticos entre poses. Atlas árbol 24.935 bytes; cinco atlas 27.608 bytes. `review/trunk-v3-detail.png` permite examinar la corteza ampliada. Los apartados anteriores de V2 y primera entrega se conservan abajo como historia, no como contrato vigente. Revisión estética aún pendiente.

## Revisión anterior · T-021 / V2

El árbol fue redibujado a partir de las dos referencias recibidas: copa continua e irregular con grupos de hojas y sombras profundas, madera bifurcada y raíces formadas desde el inicio. Original vigente: [tree-corner-v2.aseprite](tree-corner-v2.aseprite), 192×160, 13 frames: idle 1; breeze 2–13 (1,2 s). La capa Tronco-raices-fijos es constante; no hay grow, semilla o brote.

Mesa y exportaciones activas apuntan a esta versión. `archive/v1/` conserva la muestra anterior y su visor para comparar; no es el recurso vigente. Los otros cuatro iconos permanecen como muestras iniciales y aún no se adaptaron a la nueva dirección. El árbol tiene paleta propia de 18 colores; no se considera paleta ya aprobada para todo el kit. El inventario actual suma 48 frames y los cinco atlas 27.434 bytes (~26,8 KiB).

El verificador comprueba además que la región inferior del tronco/raíces es idéntica en todos los frames de la versión vigente. La aceptación visual sigue pendiente. Los datos de la primera entrega que siguen a continuación se conservan como historia y no describen el árbol activo.

## Primera entrega conservada

Creada con herramientas Aseprite 1.3.18.6 el 2026-11-05. Pendiente de revisión visual del usuario; no integrada en la aplicación.

Abrir [mesa de revisión](review/index.html) en un navegador. No necesita servidor, acceso a Firebase o credenciales. Permite reproducir el crecimiento y brisa por separado, inspeccionar frames, probar los gestos, ver el éxito de ejemplo y alternar fondo/movimiento reducido. No hay reproducción automática. Los botones son demostraciones, no guardan datos.

| Original | Tamaño | Frames/tags |
| --- | --- | --- |
| [Árbol](tree-corner.aseprite) | 192 × 160 | grow 1–24 (2,4 s), idle 25, breeze 26–31 (0,6 s) |
| [Emblema](icons/brand-tree.aseprite) | 32 × 32 | idle 1, interact 2–7 |
| [Explorar](icons/producers.aseprite) | 32 × 32 | idle 1, interact 2–9 |
| [Crear cuenta](icons/register.aseprite) | 32 × 32 | idle 1, interact 2–9 |
| [Guardar](icons/save.aseprite) | 32 × 32 | idle 1, interact 2–9, success 10 |

Cada original conserva tres capas editables, paleta de doce colores y frames de 100 ms. El árbol crece por cambios de silueta y ramas; no es un escalado de la pose final.

`exports/` contiene PNG estático de reposo, atlas horizontal de celdas fijas y JSON geométrico de Aseprite. El exportador no incluyó tags en ese JSON: cada `<id>.tags.json` los conserva a partir de metadatos leídos del original (índices desde cero); `manifest.json` registra rangos Aseprite desde uno. No confundir ambos índices.

`review/` contiene GIF de la secuencia completa, renders ampliados y hojas de contacto. Los GIF pueden repetirse según el visor y mezclan tags a propósito para la revisión; no son el contrato de reproducción de producción. La pose estática y el atlas mantienen transparencia; los renders de contacto llevan fondo crema solo para lectura.

Comprobación reproducible, con Python y Pillow disponibles:

```powershell
python design/aseprite/verify.py
```

Valida cabecera del original, cantidad de frames/dimensiones, atlas sin recortes o rotaciones, poses no vacías con transparencia, duraciones GIF/atlas, rangos de tags, hashes y equivalencia del PNG de reposo. No sustituye inspección estética o contraste de todos los botones.

Resultados: 66 frames fuente entre cinco originales; atlas PNG sumados 34.269 bytes (~33,5 KiB). No incluye la futura colección completa ni acredita el rendimiento de la web. Variante móvil de árbol y versiones de iconos sobre fondo verde pendientes para el kit; el visor usa el mismo árbol a escala entera 1 en móvil, no una variante artística nueva.

Revisión solicitada: silueta y volumen de la copa, crecimiento por etapas, legibilidad del emblema a 32 px y gestos de los tres iconos. Los contornos sobre botones verdes necesitarán variante clara en T-019. No se considera aprobado el estilo por la verificación técnica.
