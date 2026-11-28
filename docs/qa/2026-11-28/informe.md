# AgroConecta · Mejora visual premium

## Prompt 0 · Base de trabajo

| Comprobación | Resultado |
| --- | --- |
| Rama real y remoto | `git switch main` y `git pull --ff-only` correctos. `main`, `origin/main` y `git ls-remote origin refs/heads/main` coincidían inicialmente en `c3c9cab82b05e8a88716bebca667b2eddc18f2f9`. |
| Ascendencia | `git merge-base --is-ancestor 299e697 HEAD` y la misma consulta para `c3c9cab` salieron 0. |
| Archivos preexistentes | Cambios en `apps/web/next-env.d.ts` y `docs/prompts/mejora-visual-premium.md`. Sin seguimiento `docs/prompts/ejecutar-mejoras-premium.txt` y `docs/qa/2026-11-27/`. El estado de los tres worktrees auxiliares era limpio. |
| Exclusión de TXT | `git check-ignore` devolvió ambos nombres. `git ls-files -- '*apikey*.txt' 'Clave*.txt'` devolvió cero archivos. |
| Arte | Git registra 248 archivos de cada kit histórico. Cualquier consolidación necesita autorización. |
| Publicación | El enlace principal del documento histórico de Firebase ahora lleva a la demo de Render con Supabase. El cambio de rama en el panel de Render requiere autorización expresa. |
| Comandos | `npm run typecheck`, `npm run lint` y `npm run build` salieron 0 sobre la base. `npm run test:contracts` pasó 8 de 8. El build de referencia se ejecutó con el Node 26 instalado y las demás comprobaciones con Node 24.22.3. |
| Commit local | `58e70af` |

## Prompt 1 · Sistema de diseño

Commit local `9ba4f40`.

Servidor local de producción con Next y Nest en `127.0.0.1:4173`, Firestore emulado del proyecto `demo-agroconecta-premium` en `127.0.0.1:8188` y compras de ensayo activadas. En el navegador integrado, como visitante a 375 px, abrí `/`, observé el árbol y el valle, y pulsé «Ver el mercado». Llegué a `/productos`. Vi el encabezado, los filtros en una columna y el estado de catálogo vacío previo a cargar los datos ficticios. La cabecera ocupaba unos 250 px.

Se añadieron tokens de color, superficie, espaciado y foco. Plus Jakarta Sans e Instrument Serif Italic se sirven localmente con `next/font/local`. Los botones muestran el significado de la acción por texto y estilo. Las cantidades reúnen los dos símbolos con su campo. Los precios se formatean en DOP. `/dev/ui` presenta los componentes con `AGRO_UI_PREVIEW=local` o en desarrollo.

| Ruta y rol en el navegador integrado | Acción y observación |
| --- | --- |
| `/productos/371e8572-1120-4a8b-8ae2-96acbbce455c`, visitante, 375 px | Desde «Ver el mercado» abrí la ficha y pulsé sumar. Antes, el botón de 97 px con una flecha y un + quedaba en la línea siguiente. Después, con los símbolos de 44 × 44 px en una fila, el campo llegó a 2. El precio fue «RD$1,500.00» y la presentación mostró «1 pieza». |
| Misma ficha, visitante, 375 px y texto al 200 % | El centro de «Comprar ahora» apuntaba al botón correcto al llevar el foco al bloque de compra. Lo pulsé y llegué a iniciar sesión con el identificador de ese producto, cantidad 2 y la acción de compra en la URL. El centro de «Agregar al carrito» también apuntó a su propio botón. |
| Ficha de aguacate y `/carrito`, cliente, 375, 768 y 1440 px | Agregué el aguacate desde la ficha a 375 px y apareció «Cantidad guardada en tu carrito». En el carrito, restar y sumar cambió el subtotal de RD$80.00 a RD$160.00. La línea de plátano de la otra finca conservó RD$1,500.00. Vi las cantidades en una sola fila a los tres anchos. |
| `/productor/productos`, productor, 375 px | Desde «Mi cuenta → Productos» modifiqué el borrador de inventario de 180 a 181 con el botón +. «Dar de baja» abrió un diálogo con la acción en rojo. Shift+Tab desde «Volver» enfocó «Dar de baja». Escape cerró el diálogo y devolvió el foco al botón de la tarjeta. |
| `/productor/perfil`, productor, 375 px | Desde «Mi cuenta → Perfil» avancé con Tab desde «Contacto público». Se veía el campo completo y el foco pasó a «Guardar perfil», debajo del campo. El texto nativo del selector de archivo aún abrevia «Sin archivos» en móvil. Su rediseño corresponde al Prompt 8. |
| `/dev/ui`, visitante, 375 px y texto al 200 % | Abrí «Ver opciones» con Enter, vi el campo Producto del panel lateral y cerré con Escape. El foco volvió al botón «Ver opciones». |

**Comprobaciones de Edge.** Capturas a 375, 768 y 1440 px. Comprobaciones geométricas adicionales a 320 y 1920 px, y escalas de 100, 125, 150 y 200 % a 375 px en los selectores principales. Sin desborde del documento, imágenes rotas ni controles de cantidad por debajo de 44 px en las vistas medidas. Cinco análisis axe de las vistas posteriores sin infracciones. Los 401 y 404 de consola ya aparecen en la referencia. Se investigarán en los Prompts 4 y 12. [Índice de capturas y registros](prompt-01/capturas.md)

**Comandos con Node 24.22.3.** `npm run typecheck`, `npm run lint`, `npm run build` y `npm run test:pixel-web` salieron 0. La prueba de píxeles ya no rechaza los iconos del catálogo y de reintento que aparecen en el Inicio. `node --test scripts/test-integration-browser.mjs` con `B7_BROWSER=Edge` y Firestore emulado salió 0, con 62 comprobaciones y 16 auditorías axe. [Integración Edge](prompt-01/integracion-edge.json) · [Prueba de pixel art](prompt-01/t024-pixel-web.json)

En diálogos de baja, el botón que abrió el diálogo desaparece si la operación se confirma. La comprobación directa de foco cubre Escape. La captura de resultados de moderación y la colocación del foco tras una operación persistida quedan en los Prompts 8 y 9.

**Lighthouse móvil en la portada.** Edge sin interfaz y Lighthouse 12.8.2, con el mismo origen local y las dos fincas de ensayo. Una pasada por compilación dio 86 → 93 en rendimiento, 100 → 100 en accesibilidad, 96 → 96 en buenas prácticas y CLS 0 → 0. La segunda pasada supera las cuatro metas. El Prompt 12 requiere repetir la medición con el rediseño completo. [Antes](prompt-01/lighthouse-inicio-antes.json) · [Después](prompt-01/lighthouse-inicio-despues.json)

## Prompt 2 · Cabecera, navegación y pie

Commit local `6c4b2ac`.

La cabecera adherida reserva 69 px y reduce la superficie de fondo al desplazar sin mover el contenido. Los accesos móviles usan la altura medida de la barra inferior. Los destinos privados se distinguen del mercado en el menú. El pie usa una franja del valle y enlaces a la oferta pública y al registro.

| Ruta y rol en el navegador integrado | Acción y observación |
| --- | --- |
| `/`, visitante, 375 px | La cabecera anterior midió 255 px al 100 % y 928 px al 200 % con Accesibilidad abierto. En la entrega el ajuste de texto vive en un panel fuera del flujo de la cabecera. |
| `/admin/usuarios`, administrador, 375 px | Antes, la cabecera midió 249 px. Pulsé «Usuarios» en la barra nueva y se marcó como página actual. El menú carece de acceso a notificaciones para este rol. Con letra al 200 % y movimiento reducido, dos Escape devolvieron el foco primero a «Accesibilidad» y luego a «Abrir menú». Las preferencias permanecieron tras recargar. |
| `/productor` y `/productor/productos`, productor, 320 y 375 px | Antes, el panel tenía una cabecera de 305 px a 375 y 227 px a 768. Abrí el panel desde «Panel» y el inventario desde «Mis productos». En la barra a 320 px pude leer las cinco etiquetas en una fila al 100 %. «Saltar al contenido» enfocó el elemento principal. |
| `/carrito` y `/notificaciones`, cliente, 375, 768 y 1440 px | Pulsé Carrito en la barra de cinco destinos. La barra medía 63 px, igual al espacio reservado al pie. A 768 px la campana abrió Notificaciones. A 1440 px Escape devolvió el foco al avatar. |
| `/notificaciones`, productor, 768 px | La campana mostró «Notificaciones 1» y Enter abrió la aprobación de la finca, marcada sin leer. La franja del pie mostró el valle tras ajustar el recorte. |
| Ficha de plátano y finca El Conuco, visitante, 1440 px | Abrí la ficha desde Productos. La miga mostró Inicio → Productos → Frutas → Plátano del Conuco de ensayo. Desde el enlace de finca vi Inicio → Productores → Finca El Conuco de ensayo. El subrayado de sección dejó de animarse al activar Reducir movimiento. |
| `/registro?rol=productor`, visitante, 1440 px | Pulsé «Vender en AgroConecta» en el pie y apareció «Nombre completo» en el registro de productor. |

**Comprobaciones adicionales.** Edge confirmó que el menú abierto mantiene el foco al resolver una sesión demorada. A 320 px probó los cuatro ajustes de texto, controles táctiles de al menos 44 px, Escape, persistencia de preferencias y ausencia de animación del subrayado con movimiento reducido. La categoría en las migas describe la ficha. Su enlace filtrado depende de los filtros persistentes del catálogo del Prompt 4. [Prueba de navegación y tamaños](prompt-02/navegacion-320.json)

**Capturas y comandos.** Se guardaron 51 capturas antes y 51 después a 375, 768 y 1440 px de 17 combinaciones de ruta, rol y datos. Sin desborde de documento a 320–1920 px en la matriz. `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:pixel-web` y la suite B7 en Edge con Firestore aislado salieron 0. El intento que reutilizó el emulador de integración encontró dos productos ficticios con el mismo nombre. El emulador limpio resolvió la colisión de fixtures. [Comparación](prompt-02/capturas.md) · [Integración Edge](prompt-02/integracion-edge.json)

## Prompt 3 · Inicio, búsqueda y mercado

Commit local `fda3d92`.

La portada conserva el árbol, el valle y «Conectemos.». Añade un buscador con las 31 provincias y el Distrito Nacional, categorías y productos de la API, portadas de finca con iniciales cuando falta una foto, y los pasos para comprar y coordinar el retiro o la entrega. La API aporta totales de productores verificados y productos disponibles. El recuento de provincias cubiertas queda pendiente de un agregado de la API.

| Ruta y rol en el navegador integrado | Acción y observación |
| --- | --- |
| `/`, visitante, 375 × 667 px | El inicio anterior mostraba el primer CTA a partir del píxel vertical 737 en la prueba a 375 px de ancho. Con el rediseño, el buscador terminaba a 593 px y «Ver el mercado» y «Vender mi cosecha» a 660 px. Abrí el registro de productor y apareció «Nombre completo». |
| `/` y `/productos`, visitante, 375 px | Escribí «plátano», elegí La Vega y envié. Apareció Plátano del Conuco de ensayo y la URL quedó en `/productos?q=pl%C3%A1tano&location=La+Vega`. Tras recargar, los dos campos mantuvieron los valores. Después de abrir la ficha y pulsar la miga «Productos», regresé a la misma búsqueda. |
| `/productos`, visitante, 768 px | Desde Inicio pulsé «Tubérculos». El selector abrió en esa categoría. Cambié a Frutas y comprobé que el filtro se aplicó y que el foco quedó en el selector. |
| Ficha de plátano retirada y `/productos`, visitante, 768 px | Retiré temporalmente el producto de ensayo con la cuenta productora en el emulador. El sondeo de la ficha mostró «Producto no disponible». «Volver a productos» recuperó La Vega y «plátano» y mostró el estado vacío correspondiente. Al cerrar la prueba volví a publicar el artículo de ensayo. |
| `/`, visitante, 375 px y texto al 200 % | Con Tab desde la búsqueda llegué a Provincia. El campo, el selector y «Buscar» se mantuvieron en el ancho visible. La medida del documento fue 360 px frente a 375 px de ventana. |
| `/`, visitante, 375 y 1440 px | En móvil Tab desplazó la segunda tarjeta completa y el indicador cambió a posición 2 de 2. En escritorio, con cinco productos ficticios, pulsé «Siguiente» y vi la cuarta tarjeta del segundo tramo, Yautía de ensayo. La tarjeta sin foto de finca mostró el valle y las iniciales. Desde Los Cocos abrí la ficha de esa finca. |

La búsqueda por ubicación usa el texto registrado de la finca. Aún puede coincidir «Santiago» con «Santiago Rodríguez» por la búsqueda de subcadena existente. La precisión provincial y la prueba de todas las combinaciones de precio y categoría corresponden al Prompt 4.

**Capturas y comandos.** Se guardaron 12 capturas antes y 12 después a 375, 768 y 1440 px. Sin desborde de documento en la matriz de 320 a 1920 px. Tipos, lint, compilación, `npm run test:pixel-web` e integración B7 en Edge salieron 0. La prueba de zoom al 200 % detectó una rejilla demasiado rígida. Se ajustó el formulario al ancho real de la tarjeta. Para que la portada siga visible sin JavaScript, el indicador de carga de Next se limitó a los segmentos públicos de productos y productores. El resto de las pantallas conserva sus estados de carga de datos. [Comparación](prompt-03/capturas.md) · [Integración Edge](prompt-03/integracion-edge.json)

**Fallos controlados en Edge.** Reintentar recuperó las categorías tras una petición abortada. Al fallar las miniaturas se mostraron sustitutos pixel y las fichas conservaron sus enlaces. [Resultados de error y reintento](prompt-03/estados-edge.json) · [Foto fallida y carrusel](prompt-03/inicio-visitante-1440-carrusel-foto-fallida-despues.jpg)

## Prompt 4 · Catálogo y tarjetas

Commit local `6507e1a`.

El catálogo usa una cuadrícula de dos columnas hasta tableta y de tres a cuatro en escritorio. Los filtros se abren en un panel inferior en móvil. La búsqueda, la ubicación, la categoría, los precios, la disponibilidad, el orden y la página se representan en la URL. La coincidencia por provincia distingue Santiago de Santiago Rodríguez. Las tarjetas reúnen la foto 4:3, precio en DOP, disponibilidad, finca, Agregar y Guardar.

| Ruta y rol en el navegador integrado | Acción y observación |
| --- | --- |
| `/productos`, visitante, 375 px | La referencia mostraba el formulario entero antes del catálogo. Con el panel inferior elegí Frutas, La Vega y RD$1,400–RD$1,600. Apareció el plátano de ensayo. Un máximo inferior al mínimo mostró el error de rango. Escape volvió a «Filtros (4)». |
| `/productos`, visitante, 375 px con texto al 200 % | El documento midió 360 px con una ventana de 375 px. El ancho visible y el ancho total del panel coincidieron en 343 px. Los dos campos de precio quedaron dentro del panel. |
| `/productos`, visitante, 768 y 1440 px | Vi dos columnas a 768 px y cuatro a 1440 px. Al cambiar a precio ascendente apareció primero el aguacate de RD$80. Escribir «plátano del» conservó el espacio durante la búsqueda. Tras entrar a la ficha y volver, reaparecieron la búsqueda y la ubicación La Vega. |
| `/productos`, visitante, 1440 px | Con 13 productos ficticios, «Siguiente» mostró «Página 2 de 2» en `?page=2`, con una tarjeta. Abrí la ficha y usé Atrás. Volvieron la página 2 y su tarjeta. |
| `/productos`, `/carrito` y Guardados, cliente, 375 px | «Agregar» mostró la confirmación. El carrito pasó a dos plátanos y RD$3,000.00. El otro productor conservó dos aguacates y RD$160.00. Guardar dejó el corazón activo y el plátano apareció en Guardados. Al terminar devolví la línea de plátano a una unidad. |

**Fotos públicas.** Los cuatro recursos públicos de Sandía orgánica y YAUTIA respondieron con HTTP 200 y formato WebP en la consulta a Render. El fallo de la auditoría anterior quedó sin reproducir. La tarjeta intenta cargar la imagen completa si falla la miniatura y usa la ilustración de la categoría si fallan ambas. Edge reprodujo ambos fallos con peticiones controladas. [Respuestas públicas](prompt-04/medios-render.json) · [Prueba en Edge](prompt-04/estados-edge.json)

**Capturas y comandos.** Se guardaron 18 capturas antes y 18 después a 375, 768 y 1440 px. Las medidas de 320–1920 px y los registros de imágenes quedaron en el índice. Salieron 0 tipos, lint, build y pixel art. Los contratos pasaron 8 de 8. La integración de Edge contra un emulador limpio pasó 62 comprobaciones después de actualizar el recorrido para abrir el nuevo panel móvil. [Comparación](prompt-04/capturas.md) · [Pixel art](prompt-04/t024-pixel-web.json) · [Integración Edge](prompt-04/integracion-edge.json)

## Prompt 5 · Ficha de producto

La ficha muestra galería ampliable, compra y existencias en dos columnas en escritorio. El panel de móvil al 100 y 125 % lleva un selector compartido, el total y los dos botones sobre la navegación. Al 150 y 200 % los controles pasan al flujo del documento. Los totales aplican el precio por volumen correspondiente a la cantidad. La ficha distingue cero, fracción, mínimo e inventario insuficiente. El sondeo existente actualiza las existencias y mantiene un botón de reintento accesible.

| Ruta y rol en el navegador integrado | Acción y observación |
| --- | --- |
| Ficha de plátano, cliente, 375 × 667 px | En la ficha anterior los dos botones de compra estaban presentes al desplazarse. La foto midió 262 px. En la nueva ficha los botones aparecieron sobre la navegación. Escribí 0 y vi «La cantidad debe ser mayor que cero». Escribí 1.5 y vi «Pide una cantidad entera». Con 2 el total mostró RD$3,000.00. |
| Misma ficha, cliente, 375 px | Seleccioné la segunda miniatura, abrí «Ampliar foto 2» y avancé con Flecha derecha. El diálogo mostró «Foto 3 de 3». Escape cerró y devolvió el foco al control de ampliación de la foto visible. |
| Misma ficha y carrito, cliente, 375 px | Desde la zona de reseñas comprobé en la pantalla el centro de los dos botones. Toqué «Agregar al carrito». Vi la confirmación y el carrito mostró 2 unidades de plátano por RD$3,000.00. La finca de aguacates conservó 2 unidades por RD$160.00. |
| Misma ficha y compra, cliente, 375 px y texto al 200 % | Los botones quedaron en el flujo del panel. El documento midió 360 px con una ventana de 375 px. Toqué el centro de «Comprar ahora». «Confirmar compra» mostró el plátano, 2 unidades y total RD$3,000.00. Salí antes de confirmar el pedido. |
| Misma ficha, cliente, 1440 px | La foto anterior medía 320 px. En el nuevo diseño la galería midió 639 px y el panel 463 px. Vi las miniaturas, el sello en la tarjeta de la finca y los controles de compra alineados. |
| Misma ficha, cliente, 768 px | Vi tres reseñas de ensayo, promedio 3.7, desglose con una reseña de 5, una de 4 y una de 2 estrellas, fechas locales y la respuesta de la finca. El carrusel mostró los productos de El Conuco. |

**Reseñas y existencias.** La distribución corresponde al total de reseñas incluso al pedir una por página. Las tarjetas usan «Compra confirmada» porque la respuesta pública conserva la identidad de las cuentas compradoras. La prueba B6 observó diez cambios en la ficha en hasta 2,008 ms y en el catálogo de la finca en hasta 2,013 ms. También pasó pérdida de conexión, reintento, ocultación, reverificación por foco y retirada del perfil. El gesto horizontal se probó con toque simulado en Edge. [Sondeo](prompt-05/b6-realtime.md) · [Estados en Edge](prompt-05/estados-edge.json) · [Reseñas a 768 px](prompt-05/ficha-visitante-768-resenas-despues.jpg)

**Capturas y comandos.** Comparé 12 capturas antes y 12 después a 375, 768 y 1440 px. Los registros de 320 a 1920 px y las escalas de texto al 100, 125, 150 y 200 % quedaron sin desbordamiento, imágenes rotas o controles de compra por debajo de 44 px. Tipos, lint, compilación, contratos, pixel art, sondeo e integración Edge pasaron. [Comparación](prompt-05/capturas.md) · [Integración Edge](prompt-05/integracion-edge.json)

## Prompt 6 · Punto de reanudación

Primer criterio pendiente · Desde la ficha de ensayo, abrir el directorio y la finca sin foto ni descripción a 375 px y guardar su referencia antes de rediseñar las dos pantallas.
