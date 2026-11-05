# Kit pixel art · T-019

28 familias / 56 variantes editables Aseprite. Dirección derivada del árbol V3 que el usuario aceptó («Ok me gusta continua», 2026-11-05). La aceptación del árbol no se presenta como revisión estética de estos nuevos iconos.

Abrir [catálogo interactivo](review/index.html), sin servidor o conexión con AgroConecta/Firebase. Se puede buscar, reproducir gestos, probar estados de ejemplo, cambiar entre 32/64 px y activar movimiento reducido. Las dos variantes se muestran juntas, sobre crema y verde. No hay animación automática. [Lámina clara](review/contact-on-light.png), [lámina verde](review/contact-on-dark.png) y [gestos animados](review/gestures.gif).

## Inventario y uso futuro

`manifest.json` contiene los 28 IDs semánticos acordados y los enlaces a cada original/exportación. Son 56 originales RGBA de 32×32: `<id>-on-light.aseprite` para superficies claras y `<id>-on-dark.aseprite` para verdes/oscuras. Cada uno conserva tres capas (Silueta, Volumen-luz, Efectos-estados), paleta editable y frames de 100 ms. El emblema compacto se redibujó con volumen de copa y madera emparentados con V3.

| Tag Aseprite (desde 1) | Frames | Semántica |
| --- | --- | --- |
| idle | 1 | Pose de reposo y fallback |
| interact | 2–7 | Gesto de 600 ms, una pasada |
| pending | 8–11 | Solo en 15 familias asíncronas; 400 ms por ciclo durante petición real |
| success | 12 | Resultado real confirmado, no hover o envío inicial |
| error | 13 | Fallo real con texto equivalente, no solo color |

Los 13 iconos sin acción asíncrona tienen siete frames. Las quince familias asíncronas: login, register, logout, recover, password, refresh, connection, save, upload, remove-product, confirm-state, approve, reject, suspend e hide. Total 572 frames entre las dos variantes. Las etiquetas de botones permanecen visibles en la integración; los gráficos son decorativos.

La pose success de reject lleva aspa, suspend conserva pausa y hide cierra el ojo: no se dibuja un visto genérico que contradiga el estado administrativo. El botón «Confirmar estado» deberá elegir la variante de su transición real en T-020. remove-image representa retirar una asociación del editor, no borrar inmediatamente un archivo del servidor; move-up representa reordenar imágenes, distinto de upload. No hay iconos de carrito/pago o funciones añadidas al Sprint.

`exports/` tiene PNG idle y atlas horizontales de celdas fijas, sin trim/rotación, con JSON Aseprite que incluye `frameTags` y capas. Los JSON de atlas usan índices desde cero; el manifest usa desde uno. El atlas conserva transparencia. Elegir variante por superficie real, no por el sistema de temas del dispositivo. Éxito/error nunca deben dispararse antes de confirmar la operación real.

## Árbol móvil

[Original compacto](tree-corner-mobile.aseprite), 96×80, cuatro capas y 13 frames: idle 1, breeze 2–13. Se simplifica por capas desde el original aprobado: se preservan raíces de madera finas y se eliminan acentos aislados del follaje al reducir; no es un escalado borroso de una imagen plana. No cambia el original V3. La lectura de la región inferior permanece constante entre frames. [PNG](exports/tree-corner-mobile.png) y [brisa de revisión](review/tree-mobile.gif).

La adaptación compacta es nueva y está pendiente de revisión visual. La composición de esquina y comportamiento en las páginas reales se implementan en T-020. El original de escritorio aprobado sigue en `../tree-corner-v3.aseprite`.

## Reproducir y comprobar

Con Node, Aseprite 1.3.18.6 y Python/Pillow disponibles:

```powershell
./design/aseprite/kit/export-kit.ps1
python design/aseprite/kit/verify.py
```

El script acepta `-Aseprite <ruta>`; la ruta predeterminada es la instalación Steam de este equipo. Crea dibujos deterministas, genera fuentes/cels/tags en Aseprite mediante Lua y exporta PNG/atlas/JSON, árbol compacto y láminas/GIF. Los originales son editables sin el generador. Volver a generarlos reemplaza las ediciones manuales en la carpeta kit: conservar una copia antes de retocar originales a mano. Los datos intermedios regenerables de píxeles están ignorados por Git.

El uso de CLI local de Aseprite agrupa operaciones de dibujo y exportación. El MCP se utilizó para consultar fuentes y revisar renders representativos. El primer intento de CLI en PowerShell lanzó procesos GUI sin esperar; se corrigió con tubería y comprobación de existencia de salidas. La entrega final fue regenerada y validada después. La CLI puede devolver cero aun si falta un archivo: el verificador comprueba recursos y contenido, no solo exit code.

`verify.py` confirma 28 IDs únicos, 56 variantes, cabeceras de originales, dimensiones, frames/tags/capas, márgenes transparentes, poses distintas, PNG idle equivalente y atlas sin recortes. Conserva hashes y resultados en `verification.json`. También verifica árbol compacto, tags y raíces fijas. Se detectaron y corrigieron bordes recortados de logout, connection, review y move-up antes de la validación final.

Resultado actual: atlas PNG de las 56 variantes suman **45.937 bytes (~44,9 KiB)**; árbol móvil **9.505 bytes**. Esto excluye JSON, originales, láminas y código y no es una medición de transferencia o rendimiento de la aplicación. T-020 cargará solo los recursos usados por la página y viewport.

Ensayo Edge headless del visor local: 28 gestos/56 variantes, 15 familias pending/success, reset, movimiento reducido, tamaño nativo, filtro, 360/768/1280 sin overflow y sin recursos fallidos/errores JS. Captura técnica catalogue-1280.png. No acredita Safari/dispositivos físicos, contraste global, estética aceptada o DoD.

La integración, accesibilidad de controles reales y revisión visual del usuario siguen separadas. Este bloque no modifica código de `apps/`, Firebase, cuentas, inventario o el despliegue.
