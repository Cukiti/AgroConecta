# Identidad e iconos animados de AgroConecta

Fecha: 2026-11-05 · operación Real Use: spec · T-017.

**Refinamiento vigente:** tras otra petición de mejorar tronco/sombras, `tree-corner-v3.aseprite` sustituye V2 en visor y exportaciones. Cuatro capas separan sombra al suelo, tronco/raíces, copa y luz de hojas. Mantiene árbol completo, raíces fijas y únicamente brisa; V1/V2 quedan como historia. Los demás iconos siguen pendientes de adaptar.

**Cambio solicitado tras revisar la muestra (T-021):** las dos referencias de árboles enviadas por el usuario sustituyen la dirección inicial de copa por discos. El árbol debe aparecer con tronco y raíces ya formados, sin animación de semilla, brote o crecimiento de madera. La versión vigente es `design/aseprite/tree-corner-v2.aseprite`: copa orgánica texturizada, tronco bifurcado y brisa de follaje. El storyboard grow de 24 frames que figura abajo queda como propuesta histórica descartada, no requisito de implementación. La brisa vigente tiene 12 frames/1,2 s y reposo separado; se conserva movimiento reducido. La nueva muestra requiere revisión estética, no se interpreta la corrección como aceptación de todo el kit.

## Objetivo y alcance

Diseñar una identidad pixel art agrícola, cuidada y reconocible: árbol de marca que crece y se expande por la esquina del inicio, e iconos para todos los botones y llamadas a la acción existentes. El usuario solicita Aseprite, animaciones y efectos visuales. Esta entrega define el trabajo; no produce aún archivos gráficos, componentes o despliegues.

Se conservan flujos, etiquetas, permisos, formularios y datos del Sprint 1. T-016/B8 continúa con su revisión pendiente. No se incorporan botones de compra, carrito, pago, chat o funciones futuras para justificar iconos nuevos.

## Dirección propuesta: jardín editorial

Recomendación del agente, pendiente de revisión visual: pixel art artesanal con siluetas limpias, volumen discreto, luz cálida desde arriba a la izquierda y contornos de un píxel lógico. Verde bosque, salvia, crema y tierra, con acento dorado escaso. La sensación premium vendrá de coherencia, espacio y detalle, conservando tipografía de lectura normal.

Paleta propuesta, no contraste ya aprobado: bosque #193D30, verde #245C40, hoja #56834B, salvia #9CB77B, brote #CBDDA5, crema #F7F8F2, marfil #FFFDF6, tierra #694A32, corteza #9B7045, oro #C79A4B, sombra #10291F y alerta #A9443D. Transparencia real fuera de las figuras. Reservar variantes claras/oscuras cuando el icono se pierda sobre botones verdes o blancos; no recolorear automáticamente toda la ilustración.

- Iconos base de 32 × 32 píxeles lógicos; dibujo centrado en zona de 24 × 24, margen transparente para efectos. Mostrar a 32 o 64 CSS px en escalas enteras. No reducirlos arbitrariamente a 18/20 px con interpolación borrosa.
- Contorno y perspectiva compartidos; pequeñas variaciones orgánicas, sin emoji o conjuntos mezclados.
- Texto de botones conservado. El icono acompaña la acción y su animación no desplaza etiqueta, borde o foco.
- Destellos de 1–3 píxeles, sombra fija y dos tonos de luz. Evitar partículas continuas repartidas por todas las pantallas.

## Pieza principal: árbol de la esquina

Se interpreta «icono de AgroConecta en el inicio» como el emblema actual de `SiteHeader`, arriba a la izquierda. Propuesta: dos dibujos emparentados, no ampliar un icono pequeño hasta convertirlo en una ilustración borrosa.

1. Emblema compacto de 32 × 32: brote/árbol legible junto a AgroConecta, en todas las rutas.
2. Ilustración de esquina de 192 × 160: misma raíz visual, tronco y copa extendida. En inicio, una composición visual conecta emblema y árbol mediante una rama decorativa; el enlace real de marca conserva su caja y nombre accesible. La ilustración no forma un área clicable gigante.

Storyboard recomendado de crecimiento, 24 fotogramas a 100 ms (2,4 s):

| Fotogramas | Transformación |
| --- | --- |
| 1–4 | Semilla asoma de un pequeño montículo; dos raíces se abren |
| 5–8 | Brote sale, se endereza y abre dos hojas |
| 9–14 | Tronco gana altura; aparecen ramas escalonadas hacia arriba y el interior de la esquina |
| 15–20 | Grupos de hojas construyen una copa ancha, con huecos y profundidad; expansión por el marco reservado |
| 21–24 | Se revelan dos frutos dorados y un destello final; hojas se asientan |

La copa ocupa toda la zona ornamental de esa esquina, no toda la pantalla. Reservar espacio desde el primer render: propuesta de hasta 384 × 320 CSS px en escritorio (escala 2), con composición del hero adaptada para mantener título y CTA libres. En móvil, variante compacta de 96 × 80 píxeles lógicos mostrada a 192 × 160 si cabe; si no, mostrar emblema y árbol final compacto. No recortar información ni producir scroll horizontal para conservar el efecto.

Una reproducción al llegar a `/`, una vez por pestaña/sesión de navegación; volver al inicio no reinicia a cada clic. Fotograma final visible después. Al hover/foco del enlace de marca: brisa breve de 6 fotogramas, 600 ms, sin reiniciar el crecimiento. Una hoja puede desplazarse como máximo unos pocos píxeles dentro del marco. No reproducir sonido.

Propuesta para futura implementación: recordar la reproducción solo en memoria de la sesión de pestaña; sin cookies analíticas ni cambios de autenticación. Si JavaScript falla, se ve el árbol final. Con movimiento reducido, mostrar directamente ese final y no brisa/partículas. No dibujar el crecimiento con escalado uniforme: debe cambiar la silueta y nacer cada rama en Aseprite.

## Catálogo completo de iconos y gestos

Cada fila define un recurso semántico reutilizable. Todos tendrán pose estática y secuencia de interacción; las variantes de resultado se activan únicamente tras respuesta real. Gestos generales de 4–8 frames, 80–100 ms por frame, una pasada.

| ID | Acción y dibujo | Animación propuesta |
| --- | --- | --- |
| brand-tree | Inicio/AgroConecta: árbol | Crecimiento de la pieza principal; brisa breve en emblema |
| producers | Productores/explorar: surcos con dos brotes | Brotes se inclinan y una línea de luz recorre el surco |
| catalog | Ver catálogo/mis productos: caja de cosecha | Dos hojas sobresalen y vuelven a su sitio |
| account | Mi cuenta/perfil/usuarios: retrato con hoja | Hoja se abre; halo corto, sin simular verificación |
| login | Iniciar sesión: puerta con hoja | Puerta se entreabre hacia dentro |
| register | Crear cuenta: brote con pequeño signo más | Aparece una hoja nueva y el más se ilumina |
| logout | Cerrar sesión: puerta y flecha exterior | Flecha sale; puerta queda en pose base si falla |
| recover | Solicitar recuperación: sobre con semilla | Solapa se abre; sobre no «se envía» antes de respuesta |
| password | Guardar contraseña: llave y candado | Llave gira en interacción; cierre final solo al éxito |
| refresh | Actualizar/reintentar/recargar/comprobar sesión | Dos flechas alrededor de una hoja; vuelta breve |
| connection | Comprobar conexión: dos brotes enlazados | Tres puntos viajan entre tallos durante petición |
| add-product | Nuevo producto: caja con brote y más | Brote emerge de la caja |
| edit | Editar producto: lápiz con hoja | Trazo corto de dos píxeles, sin alterar el formulario |
| save | Guardar perfil/producto: caja con sello | Sello baja; marca de éxito solo tras guardado confirmado |
| upload | Seleccionar/subir archivo: foto y flecha ascendente | Flecha asciende una celda; puntos mientras se procesa |
| move-up | «Subir imagen N»: flecha y dos tarjetas | Tarjeta asciende: es reordenar, no cargar archivo |
| remove-image | Quitar imagen/foto: marco con signo menos | Menos se marca; marco queda estable, sin borrar antes de confirmar |
| remove-product | Dar de baja: caja y signo menos | Movimiento sobrio de cierre, sin explosión o celebración |
| review | Revisar productor: lupa con hoja | Lupa avanza dos píxeles y se detiene |
| administration | Administrar/moderar: escudo con hoja | Borde recibe un reflejo breve |
| confirm-state | Confirmar cambio de estado: sello | Golpe breve; resultado conserva el texto específico del estado |
| approve | Estado aprobar: escudo con visto | Visto aparece únicamente con transición confirmada |
| reject | Estado rechazar: sello y aspa | Aspa se dibuja, sin sacudidas o confeti |
| suspend | Estado suspender: escudo con pausa | Barras se asientan; no sugerir baja definitiva |
| hide | Ocultar producto: ojo con hoja diagonal | Párpado se cierra, solo tras respuesta confirmada |
| previous | Anterior/volver: flecha izquierda | Desplazamiento de un píxel y regreso |
| next | Siguiente/continuar: flecha derecha | Desplazamiento de un píxel y regreso |
| view | Ver detalle/perfil: hoja bajo lupa | Destello tenue en lente |

Son 28 familias, además de la ilustración de esquina; no 28 dibujos distintos por cada aparición. Aprobar/rechazar/suspender son variantes del control de estado existente, no botones adicionales. Inputs, selects y opciones nativas mantienen sus controles; pueden llevar un icono estático contiguo si hay espacio, sin sustituir el control del navegador.

## Mapa de integración sobre la interfaz existente

Inventario de acciones revisado en el código, sin inspección visual del navegador:

| Archivo en apps/web/app | Cobertura prevista |
| --- | --- |
| `components/site-header.tsx` | Marca → brand-tree; Productores → producers; Mi cuenta → account; Iniciar sesión → login; Crear cuenta → register |
| `page.tsx` | Explorar productores → producers; Ya tengo cuenta → login; árbol de esquina en composición hero |
| `cuenta/page.tsx` | Volver a comprobar → refresh; inicio → login; perfil → account; administrar → administration; inventario → catalog; moderar → administration; explorar → producers; cierre → logout |
| `components/auth-form.tsx` | Ir a mi cuenta → account; registro → register; inicio → login; recuperación → recover; enlaces entre formularios con su acción de destino |
| `components/password-reset-form.tsx` | Solicitud → recover; guardar nueva contraseña → password; volver al inicio de sesión → login |
| `components/workspace-access.tsx` | Comprobar sesión → refresh; volver a cuenta → account; entrar → login |
| `components/connection-check.tsx` | Comprobar conexión → connection |
| `productor/perfil/page.tsx` | Reintentar/recargar → refresh; selector de foto → upload; quitar foto al guardar → remove-image; guardar perfil → save |
| `components/product-editor.tsx` | Reintentar/recargar → refresh; selector de archivos → upload; «Subir imagen N» → move-up; quitar imagen → remove-image; guardar → save; volver → previous |
| `components/products-workspace.tsx` | Nuevo → add-product; editar → edit; baja → remove-product; ocultar → hide; comprobar productor/filtros/lista/reintentar → refresh; paginación → previous/next; cuenta → account |
| `components/administration-workspace.tsx` | Pestaña Productores → producers; Usuarios → account; revisar → review; confirmar estado → confirm-state con variante contextual; recargar/actualizar/reintentar → refresh; paginación → previous/next; cuenta → account |
| `components/public-catalog.tsx` | Actualizar/reintentar → refresh; anterior/siguiente → previous/next; ver perfil/catálogo/detalle → view/catalog según destino; volver → previous; Inicio → brand-tree; Productores → producers |
| `layout.tsx` | Salto al contenido permanece visible al foco; icono previous/next no aplica: no requiere decoración |

Rutas cubiertas: `/`, `/iniciar-sesion`, `/registro`, `/recuperar-contrasena`, `/restablecer-contrasena`, `/cuenta`, `/productores`, `/productores/[id]`, `/productos/[id]`, `/productor/perfil`, `/productor/productos`, `/productor/productos/nuevo`, `/productor/productos/[id]/editar`, `/admin/usuarios`, `/admin/productores`, `/admin/productores/[id]`, `/admin/productos`.

Los enlaces de tarjetas y breadcrumbs reutilizan iconos cuando ayuden a navegar; no repetir un árbol en cada palabra. Los botones nativos del selector de archivos y confirmaciones del navegador no se pueden sustituir con sprites sin cambiar su implementación. Se conserva el input real accesible y se especifica un activador etiquetado; los diálogos nativos permanecen nativos en esta fase. No se da por cumplida la cobertura final hasta auditar cada control renderizado y cada rol.

## Estados, efectos y accesibilidad

- Reposo: pose estática, sin decenas de bucles simultáneos. Hover y foco de teclado disparan el mismo gesto una vez; quitar/poner foco no genera acumulación de instancias.
- Pulsación: breve asentamiento de 1 píxel del dibujo, sin mover el área táctil. No retrasar navegación o envío para terminar la animación.
- Pendiente: secuencia activa mientras la petición real siga pendiente, detenida al resolver, fallar, desmontarse u ocultarse la pestaña. No anunciar porcentajes inventados.
- Éxito/error: pose de resultado con el mensaje existente, sin sustituir texto por color o icono. No mostrar aprobado por guardar un rechazo; el icono contextual debe coincidir con el estado realmente confirmado.
- Deshabilitado: estático; sin hover, festejo, escucha duplicada o aumento de brillo que parezca activación. Las etiquetas «Procesando…», «Guardando…», etc. siguen reflejando el estado real.
- Repetición: entrada del árbol <5 s sin bucle; el movimiento de espera solo durante operación. Sin destellos rápidos. Toda animación ornamental respeta `prefers-reduced-motion`; disponer de pausa global si se decide añadir después movimiento ambiental continuo.
- Sprites decorativos con `aria-hidden`; etiqueta accesible estable y texto visible. Foco existente conservado, objetivo de interacción mínimo propuesto 44 × 44 CSS px y revisión de contraste en todos los fondos.
- Movimiento reducido y fallo de carga: PNG final equivalente; botón, nombre y acción siguen disponibles. No depender del árbol para indicar sesión, stock o estado de productor.
- No animar por cada actualización automática de stock: evitar actividad repetitiva cada dos segundos y anuncios de pantalla innecesarios.

## Producción futura en Aseprite y contrato de archivos

Herramientas Aseprite descubiertas en esta sesión (crear, dibujar, frames, tags, render y exportar), no ejecutadas ni comprobadas mediante generación. Usar Aseprite como fuente editable, no generar un raster ajeno y llamarlo archivo Aseprite.

Rutas propuestas para implementación posterior:

- `design/aseprite/agro-palette.aseprite`, `design/aseprite/tree-corner.aseprite`, `design/aseprite/tree-corner-mobile.aseprite` e `icons/<id>.aseprite` dentro de esa carpeta.
- Capas separadas: silueta, volumen/luz y efecto; en el árbol añadir raíz/tronco/ramas/copa/frutos. Tags `idle`, `interact`, y cuando aplique `pending`, `success`, `error`; árbol `grow` y `breeze`.
- `apps/web/public/pixel/<id>.png` como pose estática; `<id>.sheet.png` y `<id>.json` para frames, duraciones, dimensiones y tags. Exportar atlas con celdas fijas y sin recorte variable que provoque saltos; mantener transparencia.
- GIF solo como prueba compartible de animación, no formato principal de la web: controlar pausa, estado y movimiento reducido mediante atlas en la integración.
- Componente futuro `PixelIcon` con nombre semántico, estado real y variante de fondo, más `BrandTree` para la pieza principal. Sin dependencias de animación externas por defecto; reproducción por pasos, tamaño estable y píxel nítido.
- Verificar render ampliado con nearest-neighbor después de cada familia. Corregir silueta y lectura al tamaño real antes de generar todas las variantes.

Presupuesto propuesto, pendiente de medir sobre exportaciones: atlas comprimidos de iconos usados en inicio <=150 KiB sumados; árbol activo de ese viewport <=250 KiB; carga diferida de recursos administrativos y variantes móviles/escritorio no utilizadas. No descargar el kit completo para el inicio. La página no debe esperar la animación para mostrar contenido o recibir entradas. Si no cabe el arte en ese presupuesto, simplificar frames/efectos y volver a medir; no declarar rendimiento aprobado por el objetivo.

## Verificación y orden de ejecución

1. Crear primero árbol, producers, register y save como muestra representativa en Aseprite. Renderizar hojas de contacto y animaciones para revisión visual del usuario, sin Cowork. Registrar comentarios; no interpretar silencio como aprobación.
2. Completar las 28 familias, versiones de fondo y estados, con inventario que vincule cada recurso editable a sus exportaciones. Validar dimensiones, tags, duraciones, transparencia, márgenes y tamaño real de archivos.
3. Integrar emblema/árbol, navegación y después formularios/catálogos/administración. Auditar todos los botones visibles en variantes cliente/productor/admin, formularios de error/carga y listas vacías; no inferir cobertura solo del número de sprites.
4. Comprobar teclado, foco, texto accesible, acciones y estados reales, movimiento reducido, fallo de imagen, pestaña oculta y ausencia de navegación/envíos duplicados. El sondeo de stock no reinicia efectos.
5. Revisar a 360/768/1280 CSS px y zoom 200 %, sin desbordamiento, superposición de copa/textos o saltos al cargar. Verificar móvil sin hover y fondos de cada variante. Medir transferencia y comportamiento, no solo build.
6. Ejecutar tipos/lint/build y pruebas de integración pertinentes; distinguir checks automatizados de revisión visual/dispositivos/aceptación. No atribuir aprobación premium al agente ni cerrar brechas B7 por añadir gráficos.

Hecho de esta especificación: propuesta trazada a los controles reales, storyboard, kit y estados, entrega Aseprite, límites y verificación registrados. Los recursos y su aceptación visual serán evidencia futura, no resultado de T-017.

## Decisiones y siguientes tareas

Confirmado por petición: pixel art animado con Aseprite, árbol creciente por la esquina del inicio e iconos para todos los botones actuales, con intención visual premium.

Recomendaciones aún no aprobadas visualmente: paleta, especie genérica del árbol con frutos dorados, expansión superior izquierda en zona reservada, número de frames, dimensiones, gestos y presupuesto. No se necesita entrevista para especificarlas; se validarán con la muestra. La especie no representa un cultivo comercial concreto.

- T-018: producir la muestra editable Aseprite y exportaciones revisables. Sin integración web en ese bloque.
- T-019: completar el kit de 28 familias a partir de la dirección validada; depende de T-018 y revisión visual de la muestra.
- T-020: integrar y verificar todos los controles y árbol responsive; depende de T-019. Sin publicación o cierre automático de B8.

La operación solicitada es `spec`; la creación de sprites y la implementación quedan para una petición posterior. Esta separación sigue la operación elegida y no exige una aprobación adicional para cada decisión técnica rutinaria.
