# T-021 · Corrección del árbol con referencias

## Refinamiento posterior V3

Otra petición del usuario exige mejorar tronco, sombras y conjunto. Se conserva V2 en archive/v2 y se crea tree-corner-v3.aseprite: tronco más ancho/curvo, raíces en varias direcciones, vetas/nudo de corteza, luz lateral cálida, sombra bajo copa y sombra semitransparente de suelo. Reducción de acentos en la copa y mayor profundidad inferior. Cuatro capas, paleta de 23 colores, 13 frames con idle/brisa; sin crecimiento de madera. Render final, tira de poses y detalle de tronco inspeccionados; se descartaron unas bandas de sombra intermedias que producían arcos demasiado geométricos.

verify.py salida 0 sobre V3, con transparencia, tags/duración/poses estáticas y región inferior de madera/raíces idéntica en las 13 poses. SHA256 V3: `941753bbc7178ca856d2c57bcba70fe613531ea618da6394034d58863a6bcdda`. Atlas árbol 24.935 bytes. Edge local aprobado: enlace a fuente V3, reproducción/brisa/idle, movimiento reducido, 360px sin overflow y sin errores JS. Actualización inicial de manifest falló por codificación cp1252; se corrigió a UTF-8 explícito y se repitió la validación con el hash real V3. Mesa/exportaciones finales actualizadas, sin cambiar app o nube.

Los datos V2 que siguen son históricos. La mejora entregada no equivale a aprobación estética del usuario o del resto del kit.

2026-11-05. El usuario aportó dos imágenes y pidió mejorar significativamente el árbol, con tronco/raíces ya formados. Referencias preservadas en `design/aseprite/references/`; se usan como guía visual, no se copian sus sprites al original.

Original Aseprite vigente: `design/aseprite/tree-corner-v2.aseprite`, 192×160 RGBA, tres capas: Tronco-raices-fijos, Follaje y Luz-hojas. Paleta de 18 colores, luz superior izquierda, copa continua irregular, hojas agrupadas y corteza bifurcada. No conserva los discos elípticos, frutos dorados o secuencia de semilla/brote de la primera propuesta.

13 frames de 100 ms: idle 1 y breeze 2–13. Tronco/raíces están completos desde frame 1; la capa base permanece igual por diseño. Verificación automática adicional compara la región inferior visible de tronco/raíces entre todos los frames del atlas: idéntica. Siete poses compuestas únicas; la brisa vuelve a reposo.

PNG/atlas/JSON/tags/GIF e inventario activos actualizados; fuente V1 y sus exportaciones/visor conservados en archive/v1, no eliminados. Mesa de revisión sin control de crecimiento y con pose estática, brisa, escrutinio por frame y movimiento reducido. Los otros cuatro iconos siguen sin rediseñar: la corrección se concentra en el árbol, no se declara completado T-019.

Verificación: render Aseprite revisado en final y tira de tres poses. Una llamada render con lista de un frame devolvió una previsualización vacía; se repitió con frameNumber=1, obteniendo el render correcto; PNG/atlas se validaron independientemente. `python design/aseprite/verify.py` salida 0 para los cinco originales activos, incluyendo igualdad de raíz/tronco inferior, transparencia, tags, duraciones y poses estáticas. Atlas árbol 24.761 bytes; cinco atlas 27.434 bytes. No acredita rendimiento de aplicación.

Edge headless por archivo local: salida 0; árbol completo en frame 1, sin botón de crecimiento, brisa avanza y retorna a idle, movimiento reducido estático, 360px sin overflow y cero errores JS. Sin pruebas o cambios en la web real/API/Firebase.

SHA256 fuente V2: `5ec1109162b855892bb7c522fcbe24ad1715115646116b5c4395638713d68419`.

Queda revisión estética del usuario y posterior adaptación de emblema/kit a la dirección validada. No se infiere aprobación por haber recibido referencias. Sin commit, push, despliegue o cambios de datos.
