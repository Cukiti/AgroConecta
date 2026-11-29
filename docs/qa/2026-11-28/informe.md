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

Commit local `dd28193`.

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

El último criterio verificado fue la referencia previa de las dos pantallas. Como visitante a 375 × 667 px, entré a Productores desde el menú. Vi tres fincas, la tarjeta «Sin foto de perfil», el enlace Inicio y el botón grande «Actualizar productores». Abrí Finca Los Cocos desde su tarjeta. Vi el aviso de descripción ausente, Santiago, «Actualizar perfil y catálogo» y el aguacate de ensayo.

Edge guardó referencias a 375, 768 y 1440 px del directorio, dos perfiles, la ficha de producto que enlaza a la finca e Inicio. La pausa se produjo antes de editar el código del bloque. El primer criterio pendiente es implementar el directorio filtrable por nombre y provincia. [Referencia Edge](prompt-06/antes.json) · [Traspaso](reanudar.md)

### Comprobación al retomar el QA

`main` seguía en `dd28193`, seis commits por delante de la referencia local de `origin/main`. Se reactivaron la aplicación, Firestore con la copia de ensayo y el buzón local. `/health` devolvió `status: ok` y `database: ok`. El directorio devolvió tres fincas. El Conuco del recorrido tenía 12 productos y Los Cocos tenía uno.

Edge devolvió HTTP 200 en las 25 combinaciones de ruta y ancho entre 320 y 1920 px. Las 15 capturas nuevas coincidieron byte por byte con las de referencia. Las 16 comprobaciones de escala de texto, del 100 al 200 % a 375 px, quedaron sin desbordes. La matriz registró cero imágenes rotas y cero controles medidos por debajo de 44 px. Las cuatro auditorías axe registraron cero infracciones y se repitieron los mismos avisos de consola de la referencia. `npm run test:poller` pasó 6 de 6. Las capturas nuevas y el registro de la ejecución quedaron en `%LOCALAPPDATA%/AgroConecta/qa-premium-20261128/qa-reanudacion/`. [Referencia Edge](prompt-06/antes.json)

En el navegador integrado abrí Los Cocos desde el directorio, entré al aguacate de RD$80 y regresé con «Ver perfil». El directorio conserva el botón de actualización manual y carece de filtros por nombre y provincia. El perfil conserva el texto de descripción vacía y carece de pestañas. El enlace del aguacate sale sin `volver`. En Edge, al abrir una ficha inexistente con `volver` apuntando a Los Cocos, «Volver a productos» lleva a `/productos`.

En esa comprobación el Prompt 6 seguía pendiente de implementación. El recorrido cubrió la referencia del directorio y del perfil disponibles en `dd28193`.

## Prompt 6 · Directorio y perfil de fincas

El directorio combina nombre y provincia antes de paginar, conserva las tarjetas durante la actualización automática y muestra una portada 16:9, avatar y sello. Los perfiles tienen catálogo, presentación y valoraciones en pestañas. La ubicación puede indicar la provincia o un municipio reconocido. Las ubicaciones de texto libre que no se pueden asociar a una provincia aparecen en la vista de todas las fincas. [División territorial de la ONE](https://www.one.gob.do/publicaciones/2021/division-territorial-2021/)

| Comprobación | Resultado |
| --- | --- |
| Filtros en el navegador integrado a 375 × 667 px | Santiago Rodríguez dio cero resultados en estos datos. «lós cócos» y Santiago dieron una finca. Entré desde «Ver finca». |
| Perfil en el navegador integrado a 375 × 667 px | Los Cocos mostró la portada del valle, iniciales, sello, Santiago y mes de alta. Abrí «Sobre la finca» y pasé con Flecha derecha a «Reseñas». Cada pestaña mostró su estado vacío. |
| Regreso en el navegador integrado | Abrí una ficha inexistente con el mismo origen que pasa el enlace del aguacate. «Volver a la finca» abrió el perfil de Los Cocos. |
| Retirada en vivo en Edge | Abrí el aguacate desde Los Cocos. El productor de ensayo lo retiró con la ficha abierta. La ficha cambió a «Producto no disponible» y «Volver a la finca» abrió el catálogo vacío de Los Cocos. Después repuse el aguacate y comprobé que volvió a responder en el mercado. Un origen sin UUID válido llevó al catálogo general. |
| Contacto y chat en Edge | Con una sesión de cliente de ensayo y respuestas controladas comprobé foto, descripción, valoración y enlaces WhatsApp y llamada. El teléfono extranjero y la referencia numérica se mostraron como texto. «Escribir» apareció solo con un pedido abierto de esa finca. |

Edge comparó 15 capturas a 375, 768 y 1440 px. Las 25 combinaciones de ruta y ancho entre 320 y 1920 px devolvieron HTTP 200. Las 16 comprobaciones de texto al 100, 125, 150 y 200 % quedaron sin desborde. La matriz no detectó imágenes rotas, controles medidos por debajo de 44 px ni infracciones en cuatro auditorías axe. El directorio conservó la posición de las tarjetas al recuperar el foco con una respuesta demorada. [Antes](prompt-06/antes.json) · [Después](prompt-06/despues.json) · [Recorrido Edge](prompt-06/recorrido-edge.json)

Compilación y lint pasaron. Node registró 49 pruebas aprobadas entre contratos, sondeo, PostgreSQL y Supabase, y 22 en el emulador limpio de Firestore. La comprobación de pixel art también pasó. [Pixel art](prompt-06/t024-pixel-web.json)

[Directorio a 1440 px](prompt-06/directorio-visitante-1440-fincas-despues.jpg) · [Perfil a 768 px](prompt-06/finca-visitante-768-sin-foto-despues.jpg) · [Contacto y reseñas a 375 px](prompt-06/finca-cliente-375-contacto-resenas-despues.jpg) · [Ficha retirada a 375 px](prompt-06/ficha-visitante-375-retirada-despues.jpg)

## Prompt 7 · Carrito y confirmación de compra

El carrito agrupa por finca y muestra miniaturas, cantidades editables e importes por línea. Escribir, usar los botones de cantidad o pulsar Enter actualiza el importe. «Revisar compra» espera el guardado. Si falla, el campo conserva lo escrito y ofrece reintentar. Cada finca tiene subtotal, modalidad cotizada y total propios. El resumen queda fijo a la derecha en escritorio y debajo de los productos en móvil, para dejar libre el campo de cantidad. «Quitar» ofrece «Deshacer» y el carrito vacío enlaza al mercado.

| Comprobación | Resultado |
| --- | --- |
| Navegador integrado a 375 × 667 px | Partí de una unidad de plátano por RD$1,500.00. Escribí 2 directamente en el carrito y vi RD$3,000.00 antes de pulsar «Revisar compra». En Entrega quedaron dos unidades y RD$3,000.00. Al volver encontré el 2 guardado y la segunda finca seguía en RD$160.00. |
| Edge a 375 × 667 px | Escribí 2 con un segundo de demora en el guardado. El carrito mostró RD$3,000.00 y esperó el PUT antes de avanzar. También comprobé cantidad inválida, suma con teclado, guardado al actualizar el carrito y «Deshacer» en la segunda finca. |
| Respuesta perdida en Edge | El servidor guardó 2 y el navegador perdió la respuesta. El carrito retuvo la edición y mostró el error. Al corregir a 1 y pulsar «Revisar compra» se guardó 1 y la confirmación dio RD$1,500.00. |
| Reserva y pedido en Edge | Probé el estado de vencimiento con una duración abreviada en la respuesta. Volví a reservar y el contador mostró 15 minutos. Una doble pulsación y la pérdida de la respuesta de confirmación recuperaron un solo pedido con el mismo identificador de intento. El productor recibió 2 unidades por RD$3,000.00 y el otro grupo quedó en el carrito. Cancelé el pedido de ensayo al terminar. |
| Modo demostración | Comprobé la cinta en el flujo habilitado y su ausencia cuando la respuesta del servicio indica que las compras están desactivadas. |

El flujo conserva la compra directa y muestra Carrito, Entrega y Confirmar. Con entrega a domicilio pide provincia, municipio o sector, referencia y teléfono dominicano. La confirmación incluye el tiempo restante de la reserva y el total antes del botón. El éxito muestra el brote, el número y los accesos al pedido y al chat.

La matriz de Edge cubre carrito, compra desde el carrito y compra directa. Se guardaron nueve capturas por fase a 375, 768 y 1440 px. Las comprobaciones posteriores abarcan 320 a 1920 px y texto del 100 al 200 % a 375 px. [Antes](prompt-07/antes.json) · [Después](prompt-07/despues.json) · [Recorrido Edge](prompt-07/recorrido-edge.json)

Las 15 cargas de la matriz devolvieron HTTP 200. No se midieron desbordes, imágenes rotas ni controles menores de 44 px. B7 en Edge aprobó 62 comprobaciones y 16 auditorías axe sin infracciones, incluidas la mensajería con tarifa, la dirección obligatoria, el cambio a retiro y la compra directa. Las 22 pruebas de Firestore con sus reglas pasaron, incluida la liberación real de inventario al vencer la reserva de 15 minutos. Pasaron compilación, tipos y lint. [Integración Edge](prompt-07/integracion-edge.json)

[Cantidad escrita en el carrito](prompt-07/carrito-cliente-375-cantidad-directa-despues.jpg) · [Reserva y contador](prompt-07/compra-cliente-375-reserva-despues.jpg) · [Pedido confirmado](prompt-07/compra-cliente-375-exito-despues.jpg)

## Prompt 8 · Panel del productor

El panel tiene un menú lateral en escritorio y navegación inferior en móvil. El resumen muestra existencias, pedidos pendientes, ventas por período y productos que requieren atención. La cinta de modo demostración sigue visible. El inventario ofrece edición directa de existencias y un panel lateral para editar el producto. El chat muestra estados de lectura y un aviso al cerrarse el pedido.

### Inventario

En Edge publiqué un producto de ensayo después de arrastrar y reordenar dos fotos. La vista previa reflejó los cambios. En móvil, una cantidad fraccionaria para unidades enteras mostró el error en el campo. Guardé el cambio de 7 a 5 y confirmé el valor tras recargar. También comprobé el aviso al salir con un borrador y guardé la descripción desde el panel lateral. En el navegador integrado cambié de 5 a 6 y confirmé el valor al volver a cargar el inventario. [Recorrido Edge](prompt-08/recorrido-edge.json) · [Editor lateral](prompt-08/inventario-productor-1440-editor-lateral-despues.jpg)

### Entregas

En Edge conservé el retiro en finca, añadí una zona y comprobé que la tarifa inválida enfocara el campo. Corregí el valor a RD$75.00 y se mantuvo al recargar. En el navegador integrado, a 375 × 667 px, el formulario rechazó `85.125`, guardó RD$85.00 después de la corrección y conservó la modalidad de retiro. La tarifa seguía en el formulario tras reiniciar la vista previa. [Tarifa guardada en Edge](prompt-08/entregas-productor-375-despues.jpg)

### Pedidos

En ambos navegadores pasé un pedido de Pendiente a Confirmado, En preparación, Listo para retiro y Entregado. La línea de tiempo mostró las fechas y el pedido apareció en Historial con RD$3,000.00. En Edge verifiqué que la cuenta compradora recibiera dos unidades por el mismo importe, que el chat quedara en modo lectura y que el pedido alimentara el gráfico de ventas. [Línea de tiempo móvil](prompt-08/pedido-productor-375-listo-despues.jpg) · [Gráfico de ventas](prompt-08/panel-productor-1440-venta-despues.jpg)

Edge verificó el perfil con La Vega y Constanza, el formato `809-555-0123`, la activación y retirada del enlace público a WhatsApp y el estado vacío de Cotizaciones. Se guardaron 18 capturas por fase a 375, 768 y 1440 px. Pasaron las 30 cargas de ruta y ancho de 320 a 1920 px y las 24 comprobaciones con texto del 100 al 200 %. La matriz no detectó desbordes, imágenes rotas, controles medidos por debajo de 44 px ni infracciones en seis auditorías axe. El navegador solicitó `/favicon.ico` al abrir el panel y obtuvo el mismo 404 de la referencia inicial. [Antes](prompt-08/antes.json) · [Después](prompt-08/despues.json)

Pasaron compilación, tipos y lint, además de 22 pruebas de Firestore y 22 de Supabase/PostgreSQL. La integración B7 en Edge completó 62 comprobaciones y 16 auditorías axe sin infracciones, con cobertura de compra, chat y reposición de inventario al cancelar. [Integración Edge](prompt-08/integracion-edge.json)

## Prompt 9 · Panel de administración

El panel reúne Productores, Productos y Usuarios en una barra lateral y en la navegación inferior de móvil. El resumen muestra las solicitudes pendientes, las fincas activas, los productos ocultos y las cuentas creadas en los últimos siete días. «Mi cuenta» agrupa gestión y mercado público. Para la portada de revisión se reutiliza la ilustración del valle y el avatar muestra la foto registrada o las iniciales de la finca.

### Filtros

En Edge y en el navegador integrado busqué un nombre con tilde escribiéndolo sin tilde y combiné la búsqueda con el rol Productor y el estado Activa. Al cambiar a Desactivada apareció «Sin resultados» y desapareció la paginación. También seleccioné Aprobados y volví a Pendientes en Productores. En Edge comprobé que un usuario desactivado de ensayo apareciera con el filtro correspondiente y que la alta se mostrara con fecha corta es-DO. [Usuarios filtrados en Edge](prompt-09/usuarios-admin-1440-filtros-despues.jpg)

### Revisión de productores

En los dos navegadores avancé a la página 2 de Pendientes, abrí «Revisar» con Enter y vi el representante en el diálogo. Escape cerró la ficha, conservó la página 2 y devolvió el foco al mismo enlace. Edge también comprobó que el rechazo exigiera motivo, y B7 pasó aprobación, suspensión y navegación hacia atrás y adelante. [Revisión en Edge](prompt-09/productores-admin-1440-revision-despues.jpg) · [Integración Edge](prompt-09/integracion-edge.json)

### Moderación con motivo

Desde la ficha de una finca aprobada abrí su listado de productos en ambos navegadores. En móvil, el menú «⋯» abrió «Ocultar producto». La confirmación con el campo vacío señaló y enfocó el motivo. Después de escribirlo, la yuca salió de «Sin ocultación». Al filtrar Ocultos se mostró el motivo exacto y seguía ahí tras recargar. En Edge confirmé además el registro de auditoría, la devolución de foco cuando se retiró la fila y el HTTP 404 de la ficha pública. [Diálogo de moderación en Edge](prompt-09/productos-admin-375-motivo-despues.jpg) · [Recorrido Edge](prompt-09/recorrido-edge.json)

### Acceso desde notificaciones

El alta de una finca de ensayo generó «Finca pendiente de revisión» para la cuenta administradora. En Edge abrí la notificación desde la cabecera y en el navegador integrado desde el menú móvil. «Abrir» llevó directamente al diálogo de la finca correspondiente y la notificación quedó leída. Firestore y Supabase ofrecen el flujo de notificaciones. El proveedor Prisma heredado conserva el panel y omite el acceso de notificaciones al no disponer de ese servicio.

Edge guardó 18 capturas antes y 18 después a 375, 768 y 1440 px. Las 30 cargas entre 320 y 1920 px devolvieron HTTP 200. Las 24 comprobaciones de texto del 100 al 200 % quedaron sin desbordes. La matriz midió cero imágenes rotas, cero controles menores de 44 px y cero infracciones axe. Las auditorías adicionales de los diálogos de revisión y moderación también quedaron sin infracciones. La consola conservó el 404 inicial de `/favicon.ico`. [Antes](prompt-09/antes.json) · [Después](prompt-09/despues.json)

Pasaron compilación, tipos, lint, las 62 comprobaciones B7 de Edge y sus 16 auditorías axe. Las pruebas de persistencia pasaron 22 en Firestore limpio y 37 entre Prisma y Supabase con PostgreSQL aislado. Se usaron cuentas y productos ficticios del emulador local. El modo demostración sigue activo. [Integración Edge](prompt-09/integracion-edge.json)

## Prompt 10 · Panel del cliente

Mi cuenta muestra iniciales, rol, edición del nombre y tarjetas con contadores de pedidos en curso, mensajes sin leer, guardados y carrito. Edge comprobó un elemento en cada tarjeta con la cuenta de ensayo, el aviso al guardar el nombre y el nombre persistido después de recargar. El pedido, los guardados, los mensajes y las notificaciones tienen sondeo e icono de actualización. El modo demostración sigue activo. [Panel con contadores](prompt-10/cuenta-cliente-1440-contadores-despues.jpg)

### Regreso a Guardados

En Edge y en el navegador integrado abrí Guardados como visitante, inicié sesión y volví a `/cuenta/guardados`. La cuenta sin favoritos mostró «Guarda productos con ♡ para encontrarlos rápido» e «Ir al mercado». En Edge pulsé el corazón en la tarjeta del mercado y en el navegador integrado usé «Guardar» desde la ficha. Tras iniciar sesión, ambos abrieron Guardados con el producto y el corazón activo. En Edge comprobé que un enlace de inicio de sesión con un producto indicado, sin haber pulsado antes el control de guardado en esa pestaña, regresara a Guardados conservando la lista vacía. [Estado vacío](prompt-10/guardados-cliente-1440-vacio-despues.jpg) · [Corazón activo](prompt-10/guardados-cliente-1440-corazon-despues.jpg)

### Historial de pedidos

Ambos navegadores mostraron un pedido en curso y dos en Historial, uno entregado y uno cancelado. El filtro Entregado dejó el pedido de dos unidades y RD$160.00. La ficha mostró cinco pasos con fecha y «Entregado» como paso actual. El chat del pedido cerrado mostró la conversación en modo lectura. [Historial](prompt-10/pedidos-cliente-1440-historial-despues.jpg)

### Reseñas

Confirmé la recepción, entré con «Dejar reseña», seleccioné las estrellas con el teclado y publiqué un comentario. Usé cuatro estrellas en Edge y cinco en el navegador integrado. Las reseñas se conservaron al recargar y aparecieron en la ficha pública de su producto. [Reseña publicada en móvil](prompt-10/pedido-cliente-375-resena-despues.jpg)

### Notificaciones

En ambos navegadores aparecieron los grupos Hoy, Ayer y una fecha anterior. Marqué un aviso individual, abrí la fila de un mensaje y llegué a la conversación correspondiente. El aviso quedó leído. «Marcar todas como leídas» incluyó los avisos de la segunda página, y Edge confirmó el total de cero no leídas después de recargar. [Agrupación en móvil](prompt-10/notificaciones-cliente-375-agrupadas-despues.jpg) · [Recorrido en Edge](prompt-10/recorrido-edge.json)

Edge guardó 15 capturas antes y 15 después a 375, 768 y 1440 px. Las 25 cargas entre 320 y 1920 px devolvieron HTTP 200. Las 20 comprobaciones de texto del 100 al 200 % quedaron sin desbordes. La matriz no detectó imágenes rotas, controles medidos por debajo de 44 px ni infracciones axe. Se repitió el 404 previo de `/favicon.ico`. [Antes](prompt-10/antes.json) · [Después](prompt-10/despues.json)

Compilación, tipos y lint pasaron. B7 completó 62 comprobaciones y 16 auditorías axe en Edge, con la respuesta a una cotización desde la cuenta productora entre los casos de regresión. Pasaron 22 pruebas en Firestore limpio y 31 entre Supabase con PostgreSQL aislado y los contratos. La prueba de persistencia comprobó CSRF y que el marcado masivo solo afectara a la cuenta autenticada. [Integración Edge](prompt-10/integracion-edge.json)

## Prompt 11 · Registro, inicio de sesión y recuperación

### Registro por pasos

En Edge y en el navegador integrado seleccioné Productor con Espacio, comprobé que Enter en Datos validara el campo sin enviar el alta y completé Rol, Datos, Finca y Listo. A 1366 × 768 px se veían las dos tarjetas de rol y «Continuar» en la primera pantalla. En móvil probé mostrar y ocultar la contraseña, el indicador de fuerza y el selector de provincia. Edge confirmó que volver de Finca conserva los datos, que dos pulsaciones envían una sola solicitud y que un correo ya registrado devuelve el foco al campo. El teléfono de la finca es opcional, usa formato dominicano y queda registrado para llamadas. [Tarjetas de rol](prompt-11/registro-visitante-1366-roles-despues.jpg) · [Paso Finca](prompt-11/registro-visitante-1366-finca-despues.jpg)

### Regreso a Guardados

En ambos navegadores abrí Guardados como visitante, seguí «Regístrate», completé el alta de cliente e inicié sesión desde el enlace de confirmación. El destino se conservó en cada paso y la sesión abrió Guardados con el estado vacío de la cuenta nueva. Edge también verificó la validación con foco en el campo y que la contraseña de inicio de sesión quedara fuera de la URL con JavaScript desactivado. [Retorno a Guardados en móvil](prompt-11/guardados-cliente-375-retorno-despues.jpg)

### Enlaces de recuperación inválidos

Edge y el navegador integrado mostraron «Este enlace ya no es válido» y «Solicitar otro enlace» cuando faltaba el token, tenía formato incorrecto o era desconocido. El formulario de contraseña quedó oculto y el fragmento inválido se retiró de la URL. Edge comprobó también enlaces vencidos y usados, y que recargar con un enlace válido permita continuar. El navegador integrado confirmó el mensaje genérico al pedir otro enlace con un correo ficticio. B7 completó además el cambio de contraseña mediante un enlace válido. [Estado inválido en móvil](prompt-11/recuperacion-visitante-375-invalido-despues.jpg) · [Recorrido en Edge](prompt-11/recorrido-edge.json)

Edge completó 20 cargas de ruta y ancho entre 320 y 1920 px, 16 comprobaciones de texto del 100 al 200 % y cuatro auditorías axe. La matriz quedó sin infracciones, desbordes, imágenes rotas ni controles medidos por debajo de 44 px. La consola registró el 401 de sesión anónima y el 404 del favicon. Se descartaron las capturas iniciales de este bloque porque mezclaban versiones de los recursos durante la recompilación. [Referencia previa de registro](prompt-03/registro-productor-visitante-1440-primer-campo-antes.jpg) · [Matriz y capturas actualizadas](prompt-11/despues.json)

Pasaron compilación, tipos y lint. B7 en Edge completó 62 comprobaciones y 16 auditorías axe sin infracciones. Pasaron 22 pruebas en Firestore, 22 en Supabase con PostgreSQL aislado y 21 entre recuperación con Prisma/PostgreSQL y contratos. La validación previa del enlace quedó cubierta sin consumir el token. El modo demostración siguió activo. [Integración Edge](prompt-11/integracion-edge.json)

## Prompt 12 · Microinteracciones, rendimiento y estados globales

### Carga

Edge a 375 × 667 px y el navegador integrado mostraron los esqueletos del catálogo al demorar la primera respuesta de datos. A los dos segundos apareció «Despertando el servidor…» con el árbol pixelado. Edge comprobó que el árbol quedara quieto al activar movimiento reducido y observó la transición de vista al entrar al mercado. Se añadió carga por tipo de pantalla en catálogo, fichas, cuenta, carrito, compra y paneles. El retraso se simuló en la vista local. La espera previa a recibir el documento depende del alojamiento. [Edge con carga lenta](prompt-12/edge-375-carga-lenta.jpg)

### Desconexión

En Edge activé el modo sin conexión con el catálogo abierto. El aviso apareció y los productos ya cargados siguieron visibles. Al cambiar el orden, la consulta falló y apareció «Reintentar». En el navegador integrado corté la conexión de la consulta mediante un proxy local y verifiqué que la pantalla ofreciera el mismo botón. Edge comprobó además que el servicio desactivado mostrara su propio mensaje y que una ruta inexistente devolviera 404 con una salida en español. La sesión anónima respondió 200 con `session: null`, el favicon devolvió 200 y la visita normal a inicio y catálogo quedó sin errores de consola. [Edge sin conexión](prompt-12/edge-375-desconexion.jpg)

### Reintento

Tras restaurar la red, el catálogo volvió a mostrar los productos en ambos navegadores. Edge conservó el orden seleccionado y recuperó una acción de Guardados desde el aviso global. También confirmó los avisos al guardar, quitar y añadir productos, sin tapar la barra inferior. La auditoría axe de filtros y catálogo sin conexión no detectó infracciones. El panel de filtros mantuvo el foco dentro durante Tab y lo devolvió al botón al pulsar Escape. En los datos de seguimiento, los fallos marcan la hora de la última respuesta conservada. [Edge después de reintentar](prompt-12/edge-375-reintento.jpg) · [Recorrido en Edge](prompt-12/recorrido-edge.json)

### Lighthouse móvil

Medianas de tres pasadas por ruta y fase con Lighthouse 12.8.2 en Edge sin interfaz. Las dos fases usaron un visitante, el mismo servidor local, los mismos datos, emulación a 412 × 823 px y el perfil móvil simulado de Lighthouse.

| Pantalla | Rendimiento | Accesibilidad | Buenas prácticas | CLS |
| --- | ---: | ---: | ---: | ---: |
| Inicio | 82 → 88 | 100 → 100 | 96 → 100 | 0 → 0 |
| Catálogo | 87 → 85 | 98 → 100 | 96 → 100 | 0,1163 → 0,0012 |

Las dos pantallas alcanzaron las cuatro metas. El rendimiento del catálogo bajó dos puntos y su LCP mediano pasó de 3,15 a 3,89 s. La página inicia antes la consulta del catálogo y la primera foto visible. El API agrupa las lecturas de productores, unidades, categorías y fotos. Las imágenes del catálogo eligen entre dos tamaños, cargan en diferido fuera de la primera fila y reservan su proporción. La ilustración de la portada para pantallas de hasta 480 px pasó de 27,2 a 14,2 KB. [Inicio antes](prompt-12/lighthouse-inicio-antes-2.json) · [Inicio después](prompt-12/lighthouse-inicio-despues-2.json) · [Catálogo antes](prompt-12/lighthouse-catalogo-antes-3.json) · [Catálogo después](prompt-12/lighthouse-catalogo-despues-2.json)

Pasaron la compilación, los tipos, lint, las seis pruebas del sondeo y las 22 de Supabase/PostgreSQL. La integración B7 en Edge completó 62 comprobaciones y 16 auditorías axe sin infracciones. El modo demostración siguió activo. Se exportaron los datos locales de prueba en `%LOCALAPPDATA%/AgroConecta/qa-premium-20261128/firestore-prompt12-20261129` para recuperarlos al encender la computadora. [Integración en Edge](prompt-12/integracion-edge.json)

## Prompt 13 · QA visual final

El informe del 29 de noviembre recoge 240 capturas de 48 escenarios en las 36 rutas, con los resultados por pantalla y las comprobaciones en el navegador integrado. El usuario aprobó el diseño final. [Informe y aprobación visual](../2026-11-29/informe.md#aprobación-visual)
