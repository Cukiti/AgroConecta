# T-018 · Muestra editable Aseprite

2026-11-05 · creación local; sin integración, publicación o acceso a nube.

- Cinco originales: tree-corner 192×160/31 frames; brand-tree 32×32/7; producers y register 32×32/9 cada uno; save 32×32/10. Total 66 frames a 100 ms. Cada original tiene tres capas y paleta común editable de doce colores.
- Árbol: grow 1–24, idle 25, breeze 26–31. Iconos: idle/interact; save tiene success separado. La revisión de renders mostró semilla, brote, ramas, copa y frutos, y gestos de los iconos; no se atribuye aprobación estética al usuario.
- Herramientas Aseprite utilizadas: create_sprite, set_layer_properties, add_layer, create_palette, add_frames, draw_grid, set_frame_durations, create_tag, render_sprite, export_png, export_spritesheet, export_gif y get_sprite_info. Dibujo por grids de píxeles en Aseprite, sin generador de imágenes externo ni raster importado como sustituto del original.
- Exportador JSON geométrico no incluye tags: se conserva exportación original y archivo tags separado, construido de get_sprite_info y validado contra manifest. Índices Aseprite 1-based y atlas 0-based documentados.
- `python design/aseprite/verify.py`: salida 0. Originales RGBA, dimensiones/conteos correctos; todos los frames con píxeles visibles/transparencia, múltiples poses, atlas sin trim/rotación, duraciones correctas, tags dentro de rango y PNG estático igual al idle. GIF total por sprite coincide con atlas, incluyendo frames repetidos. Atlas sumados 34.269 bytes; no es una medición de la aplicación.
- Mesa local `design/aseprite/review/index.html`, sin servidor/API/credenciales. Ensayo Edge headless por archivo local, salida 0: crecimiento retorna al frame 25, éxito de ejemplo en frame 10 de save, movimiento reducido permanece estático, viewport 360 sin overflow, cinco fondos alternables y sin errores JS. Captura técnica local review-mobile.png; no prueba dispositivos reales o aceptación visual.
- Renders de contacto revisados directamente mediante herramientas Aseprite: árbol final/storyboard, cuatro gestos del emblema/producers/register y secuencia de save. GIF y mesa interactiva entregados para revisión propia del usuario, sin Cowork.
- Limitaciones: muestra del estilo, no 28 familias completas; fondo verde necesita variante clara; variante móvil artística pendiente; no integración web o nuevos checks CI. T-016/B8 conserva pendientes y preview/live anteriores. Sin commits, push o cambios en apps/API/datos/secretos por este bloque.

T-018 completa la creación y entrega de la muestra. La revisión visual del usuario sigue pendiente y es dependencia de T-019, no una aprobación inferida. Inventario y hashes reproducibles en `design/aseprite/manifest.json` y salida de verify.py.
