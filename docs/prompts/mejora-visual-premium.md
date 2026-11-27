# AgroConecta · Prompts para la mejora visual premium

Diagnóstico realizado el 27-nov-2026 sobre **https://agroconecta-r69f.onrender.com**. Se revisaron las pantallas públicas a 375 px y 1440 px, y los paneles de administrador, productor y cliente con sesión real. Se incluyen los errores graves encontrados.

Cómo usar este documento:

- Ejecuta los prompts **en orden**. El **Prompt 0 es obligatorio** antes que cualquier otro.
- Cada prompt es independiente. Pega primero el bloque **«Reglas comunes»** y debajo el prompt que toque.
- Un prompt por sesión de agente. Revisa visualmente el resultado (la revisión visual la hace el usuario) antes de pasar al siguiente.

---

## Reglas comunes (pegar al inicio de CADA prompt)

```text
REGLAS DE TRABAJO — AgroConecta

1. RAMA: trabaja SIEMPRE en la rama main, directamente en la carpeta real
   C:\Users\ander\PROYECTOS\Paginas_Web_VSCode\AgroConecta.
   - Antes de tocar nada: `git switch main` y `git pull --ff-only`.
   - Comprueba que main contiene el commit 299e697 («Diseñar el sello pixel art de productor
     verificado») o uno posterior: `git merge-base --is-ancestor 299e697 main`. Si no lo
     contiene, DETENTE y avisa: hay que ejecutar antes el Prompt 0.
   - NO crees worktrees, ramas nuevas ni copias. NO trabajes en .local/*.
   - Haz commit en main al terminar, con un mensaje descriptivo. No hagas push sin permiso
     expreso del usuario.

2. NEXT.JS: lee apps/web/AGENTS.md. Next 16 tiene cambios incompatibles; consulta
   node_modules/next/dist/docs/ antes de usar cualquier API (fuentes, imágenes, View
   Transitions, loading, metadata).

3. ESENCIA QUE NO SE PIERDE: es AgroConecta, un mercado agrícola dominicano cálido y cercano.
   - Paleta base: verde bosque #183B2B (texto), verde #245C40 (primario), crema #F4F7F0 /
     #F7F8F2 (fondo), ocre/mango #A36B13 y #D4AC65 (acentos), bordes verde apagado.
   - Pixel art propio: árbol de la marca, iconos animados (PixelMotionRoot, pixel-icon,
     pixel.css), valle del hero (valley.css), personajes del registro y sello de verificado.
   - Titular con «Conectemos.» en serif cursiva; tono cercano, tuteo.
   «Premium» significa más profundidad, jerarquía, ritmo y movimiento, NO otra marca. Si una
   pantalla necesita un cambio brusco, hazlo como rediseño de esa pantalla o panel,
   conservando la paleta, el pixel art y el tono.

4. LAYOUT SIN ROTURAS (obligatorio en todo lo que toques):
   - Los botones nunca empujan a otros elementos. Hover, focus, active y loading NO cambian
     tamaño, padding ni borde: usa transform, box-shadow y opacity. El estado de carga
     conserva el ancho (spinner superpuesto o ancho mínimo fijo).
   - Reserva espacio para los mensajes de error y estado (min-height o posición absoluta), para
     que el formulario no salte.
   - Nada se solapa ni se corta: inputs de archivo, chips, badges y textos largos (nombres en
     MAYÚSCULAS, emojis en nombres) se ajustan con min-width:0, overflow-wrap y line-clamp.
   - Sin scroll horizontal entre 320 y 1920 px. Objetivos táctiles de al menos 44×44 px.
   - Aprovecha el ancho: en escritorio, rejillas y paneles laterales en vez de una columna
     estrecha de 600–850 px con grandes márgenes vacíos; en móvil, densidad cómoda (catálogo
     a 2 columnas, no 1).
   - Debe funcionar con el menú de Accesibilidad en 100, 125, 150 y 200 % de texto.

5. MOVIMIENTO: 150–250 ms con ease-out, animando solo transform y opacity. Respeta
   prefers-reduced-motion y la preferencia existente de PixelMotionRoot. Nada de librerías
   pesadas; CSS y hooks propios. Si de verdad hace falta un carrusel con librería, solo
   Embla (ligera), justificándolo.

6. CONTEXTO DOMINICANO:
   - Locale es-DO, zona America/Santo_Domingo.
   - Dinero: crea UNA utilidad formatMoney() con Intl.NumberFormat('es-DO', { style:
     'currency', currency: 'DOP' }) → «RD$1,500.00», y úsala en TODA la app. Hoy se muestra
     «RD$ 1500.00» sin separador de miles.
   - Pluralización correcta: «1 pieza», «600 piezas», «4 sacos», «1 docena». Hoy sale
     «1 piezas» y «4 Saco». Crea una utilidad pluralize() basada en la unidad.
   - Teléfonos: +1 809 / 829 / 849, formato (809) 555-0100; enlace de WhatsApp
     https://wa.me/1809XXXXXXX y enlace tel:.
   - Provincias: las 31 provincias + Distrito Nacional (Azua, Bahoruco, Barahona, Dajabón,
     Distrito Nacional, Duarte, El Seibo, Elías Piña, Espaillat, Hato Mayor, Hermanas Mirabal,
     Independencia, La Altagracia, La Romana, La Vega, María Trinidad Sánchez, Monseñor Nouel,
     Monte Cristi, Monte Plata, Pedernales, Peravia, Puerto Plata, Samaná, San Cristóbal, San
     José de Ocoa, San Juan, San Pedro de Macorís, Sánchez Ramírez, Santiago, Santiago
     Rodríguez, Santo Domingo, Valverde).
   - Vocabulario local en textos e ilustraciones: víveres, guineo, plátano, habichuelas,
     auyama, yautía, batata, lechosa, chinola, aguacate, «mano de plátano», «racimo»,
     «colmado», «finca», «conuco». No uses «frijoles», «calabaza», «papaya» ni «maracuyá».
   - No inventes datos: cifras, reseñas y estadísticas salen solo de la API. Los textos de
     ejemplo son ficticios y deben estar marcados como tales.

7. ALCANCE: no cambies contratos (packages/contracts), API ni base de datos salvo que el
   prompt lo pida. No elimines funciones existentes (carrito, pedidos, chat, reseñas,
   cotizaciones, guardados, notificaciones, accesibilidad). Mantén las pruebas existentes.

8. SKILLS RECOMENDADAS (si están disponibles): design:design-system, design:design-critique,
   design:ux-copy, design:accessibility-review, frontend-design (plugin), UI Design Review
   (plugin) y el agente real-use:especialista con la lente «diseño UI».

9. VERIFICACIÓN AL TERMINAR (obligatoria, informa la salida real):
   - npm run typecheck, npm run lint, npm run build y las pruebas relacionadas.
   - Capturas con Playwright usando Edge (chromium.launch({ channel: 'msedge' })) a 375, 768
     y 1440 px de cada pantalla tocada, antes y después, guardadas en docs/qa/<fecha>/.
   - Comprueba por script: document.documentElement.scrollWidth <= innerWidth; ningún par de
     elementos interactivos visibles se intersecta; ningún objetivo táctil mide menos de
     44 px; sin errores nuevos en consola.
   - No declares aprobada la revisión visual: la hace el usuario. Actualiza .cru/TASKS.md y
     .cru/LOG.md.
```

---

## Prompt 0 · Poner main al día (ERROR GRAVE, hacer primero)

> **Estado 27-nov-2026:** ejecutado. `main` ya está en `299e697`, la documentación apunta a Render y `.gitignore` protege los `.txt` de claves. **Falta:** `git push origin main` (con permiso del usuario), cambiar la rama del servicio en Render a `main` y decidir si se borran los worktrees de `.local/` y las ramas `codex/*`. Se conserva el prompt como referencia.

```text
Contexto verificado el 27-nov-2026:
- La rama main local y origin/main están en 25d9fa4 (4-nov). Van 34 commits por detrás de
  lo que está publicado en Render.
- Todo el trabajo reciente es una sola línea lineal: origin/codex/render-supabase =
  origin/codex/insignia-productor-verificado = 299e697 (26-nov). Las ramas
  codex/marketplace-sprints-2-3, codex/reserva-demo-noviembre, codex/perfil-productor-render
  y feature/entrega-sprint-1 ya están contenidas en ella.
- main es ancestro de 299e697, así que es posible un fast-forward limpio.
- Hay worktrees en .local/marketplace-sprints-2-3, .local/release-reunion-20261126 y
  .local/render-supabase-worktree.

Tareas:
1. Revisa `git worktree list` y el `git status` de cada worktree. Si alguno tiene cambios sin
   commit, LISTA los archivos y PREGUNTA al usuario antes de seguir. No descartes nada.
2. En la carpeta real: `git switch main`, `git fetch --all`,
   `git merge --ff-only origin/codex/render-supabase`. Confirma que HEAD = 299e697 o
   posterior.
3. Pregunta al usuario si quiere `git push origin main`. Solo con su sí.
4. Render: render.yaml tiene autoDeployTrigger: off y no fija la rama. Indica al usuario que
   en el panel de Render cambie la rama del servicio «agroconecta» a main. No lo hagas tú ni
   toques credenciales.
5. Tras confirmar que no hay cambios pendientes, propone eliminar los worktrees de .local/ con
   `git worktree remove` y las ramas codex/* ya fusionadas. PREGUNTA antes de borrar.
6. Documentación desfasada: README.md, docs/firebase.md y .cru/PROJECT.md siguen apuntando a
   https://agroconecta-2026.web.app, que ahora devuelve 404 «Site Not Found». Actualízalos a
   https://agroconecta-r69f.onrender.com y apunta la migración a Render/Supabase en
   .cru/LOG.md y .cru/DECISIONS.md.
7. Higiene de secretos: en la raíz existen «Clave supabase.txt» y «Supabase apikey.txt»,
   ignorados solo mediante .git/info/exclude, que no se comparte. Añade patrones a .gitignore
   (*apikey*.txt, Clave*.txt) y recomienda al usuario mover esas claves a un gestor o a .env
   fuera del repo. NO leas ni muestres su contenido.
8. Carpetas sin seguimiento Ilustraciones/aseprite/kit y design/aseprite/kit (JSON de pixel
   art, ~2,3 MB, duplicadas): pregunta si se versionan; si sí, deja una sola copia en design/.

Terminado cuando: main = 299e697 o posterior, la documentación apunta a Render y el usuario
sabe qué falta hacer en el panel de Render.
```

---

## Prompt 1 · Sistema de diseño premium: tokens, tipografía y botones con significado

```text
Objetivo: base visual coherente y viva sin perder la esencia. Hoy globals.css (~1000 líneas)
usa colores sueltos, Arial y botones cuyo color no significa nada: en «Mi cuenta», «Mercado»
y «Revisar» son verdes rellenos, mientras que «Productores» y «Moderar» son blancos sin borde.

Tareas:
1. Tokens CSS en :root (archivo apps/web/app/tokens.css importado en layout):
   - Color semántico:
     --c-primary (verde #245C40) = acción principal (comprar, guardar, publicar).
     --c-accent (mango/ocre #C98A1B, sobre #A36B13 para texto) = añadir al carrito,
       destacar precio.
     --c-info («mar Caribe» #2F6F8F) = mensajes y notificaciones.
     --c-success (verde hoja) = disponible, entregado.
     --c-warning (ámbar) = pocas existencias, pendiente.
     --c-danger (rojo arcilla #A23E32) = ocultar, dar de baja, cancelar.
     --c-neutral = secundarios.
     Cada color con variantes -50/-100/-600/-700 y contraste AA comprobado.
   - Superficies: fondo crema, tarjeta blanca cálida, tarjeta elevada.
   - Radios 8/12/16/24; sombras sm/md/lg cálidas (tinte verde); espaciado en escala de 4 px;
     z-index con nombre.
2. Tipografía con next/font, autoalojada (consulta la doc de Next 16): una sans moderna y
   legible para UI (p. ej. «Plus Jakarta Sans» o «Bricolage Grotesque» para títulos e
   «Inter» o «Plus Jakarta Sans» para el texto) y una serif cursiva para el acento
   «Conectemos.» (p. ej. «Fraunces» o «Instrument Serif»). Escala con clamp() para
   h1–h4/body/small. Debe respetar data-text-size del menú de Accesibilidad.
3. Componente Button (o clases .btn) con variantes primary | accent | secondary (outline) |
   ghost | danger | danger-outline, tamaños sm/md/lg y estados:
   - hover: translateY(-1px) + sombra md.
   - active: scale(.98).
   - focus-visible: anillo ocre de 3 px.
   - loading: spinner pixel centrado y texto en opacity 0, ancho conservado.
   - disabled: claramente distinto de «secundario». Hoy «Guardar nombre», «Guardar cantidad»
     y «Quitar modalidad» parecen desactivados cuando no lo están.
   Icono pixel + texto con gap fijo.
   BUG: en los selectores − / + cada botón muestra una flecha pixel Y el símbolo − o +. Deja
   solo el símbolo y agrupa [−][cantidad][+] en un control de 44 px de alto que NUNCA se
   parta en dos líneas. Hoy el «+» baja a otra línea en el detalle de producto, en Mis
   productos y en el carrito.
4. Aplica la semántica en toda la app: «Ocultar producto» y «Dar de baja» → danger-outline con
   confirmación; «Agregar al carrito» → accent; «Comprar ahora», «Guardar» y «Publicar» →
   primary; «Actualizar…» → ghost con icono.
5. Componentes base reutilizables: Badge/StatusChip con color por estado (Disponible, Pocas
   unidades, Agotado, Pendiente, Confirmado, En preparación, Listo para retiro, Entregado,
   Cancelado, Público, Privado, Oculto, Aprobado, Suspendido); Card (normal, interactiva con
   elevación al hover, seleccionada); Toast (éxito, error, info) con región aria-live;
   Skeleton; EmptyState con ilustración pixel; Modal y Drawer accesibles (focus trap, Esc,
   devuelven el foco) que sustituyan los window.confirm y confirm-action actuales.
6. Página interna /dev/ui (excluida del sitemap y protegida, o solo en desarrollo) que muestre
   todos los componentes y estados para la revisión visual.

No cambies la estructura de las pantallas todavía, salvo aplicar las variantes de botón.
```

---

## Prompt 2 · Cabecera, navegación y pie de página

```text
Problemas vistos:
- Móvil (375 px): la cabecera ocupa 3 filas (~250 px) antes del contenido; «Crear cuenta»
  queda sola.
- Tableta (800 px) con sesión: los enlaces se parten en 2 filas y «Mi panel» y «Mi cuenta»
  quedan sueltos a la derecha.
- «Accesibilidad» es un <details> con triángulo ▶ que desentona.
- Notificaciones usa el icono de lupa, igual que Cotizaciones y Pedidos.
- Sin estado activo: no se sabe en qué sección estás.
- Pie de página mínimo («AgroConecta · Conexiones que nacen del campo»).

Tareas:
1. Cabecera fija (sticky) de 64–72 px. Al hacer scroll, fondo crema translúcido con
   backdrop-filter, sombra suave y altura algo menor, sin saltos de layout.
2. Escritorio: logo | Productos · Productores (con indicador activo: subrayado ocre animado,
   como en el mockup design/screens/01-catalogo.png) | a la derecha, iconos con badge: Carrito
   (cliente), Mensajes, Notificaciones (campana pixel nueva) y menú de avatar (Mi cuenta, Mi
   panel, Accesibilidad, Cerrar sesión).
3. Móvil (<768 px): barra superior con logo + carrito + botón de menú; menú en Drawer lateral.
   Barra inferior fija (tab bar) por rol:
   - Cliente: Inicio, Productos, Carrito, Pedidos, Cuenta.
   - Productor: Panel, Productos, Pedidos, Mensajes, Cuenta.
   - Administrador: Productores, Productos, Usuarios, Cuenta.
   Reserva padding-bottom para que la barra no tape contenido (incluye
   env(safe-area-inset-bottom)).
4. Accesibilidad: botón de icono con popover (tamaño de texto 100/125/150/200 %, reducir
   movimiento) en vez del <details>.
5. Badge del carrito con animación «bump» al añadir, y contador de notificaciones sin leer.
6. Pie de página rico (sin datos inventados): marca + lema, enlaces (Productos, Productores,
   Vender en AgroConecta, Crear cuenta), bloque «Hecho en República Dominicana 🇩🇴» discreto,
   franja de valle pixel art y año. En móvil, columnas apiladas o acordeón.
7. Breadcrumb real a la izquierda bajo la cabecera (Inicio / Productos / Categoría / Producto)
   en lugar de los enlaces sueltos con iconos alineados a la derecha que hay ahora en
   /productores/[id] y /productos/[id].
```

---

## Prompt 3 · Inicio: rediseño con carruseles y paneles

```text
Estado actual: hero pixel art con árbol y valle (muy bueno, se conserva), tarjeta de texto y
botones; «Conoce a quienes cultivan» con 4 productores; dos bloques «Si cultivas / Si
compras». En la portada no hay productos ni categorías. La tarjeta de «ANTONIO VENDE BUENO»
sale con la foto en blanco (sin placeholder). En móvil el hero solo muestra el árbol y el
título; los CTA quedan fuera de la primera pantalla.

Rediseño (conserva el hero pixel, el árbol animado y «Conectemos.»):
1. Hero: añade un buscador grande «¿Qué buscas hoy? Plátano, aguacate, habichuelas…» con
   selector de provincia, que lleve a /productos con los filtros puestos. CTA «Ver el
   mercado» (primary) y «Vender mi cosecha» (accent). En móvil, título + buscador + CTA dentro
   de la primera pantalla (el árbol se reduce o pasa al fondo).
2. Carrusel de categorías: chips grandes con icono pixel por categoría (las categorías salen
   de la API, no se inventan), con scroll-snap horizontal, flechas en escritorio y swipe en
   móvil.
3. «Frescos de hoy»: carrusel de productos reales (los más recientes o disponibles) con la
   nueva ProductCard del Prompt 4, flechas, indicadores de posición y autoplay desactivado
   por defecto.
4. «Conoce a quienes cultivan»: carrusel o rejilla de productores con portada, avatar, sello
   verificado y provincia. Placeholder pixel (valle + iniciales) cuando no hay foto.
5. Panel «Cómo funciona» en 3 pasos ilustrados: Elige → Pide y conversa con el productor →
   Retira en finca o coordina la entrega. Aparecen con animación al entrar en pantalla.
6. Franja de cifras reales desde la API (productores verificados, productos disponibles,
   provincias cubiertas), con contador animado. Si la API no ofrece el dato, no se muestra.
7. Banda CTA para productores («Publica por caja, saco, docena o unidad») con personaje pixel
   del registro.
8. Revelado suave al hacer scroll (IntersectionObserver), respetando el movimiento reducido.
```

---

## Prompt 4 · Catálogo /productos y tarjetas de producto

```text
Problemas vistos:
- Las tarjetas tienen alturas y proporciones de imagen distintas (object-fit: contain con
  imágenes verticales y horizontales mezcladas).
- ERROR GRAVE: «Sandía orgánica» y «YAUTIA» salen con la imagen en blanco en el catálogo
  público, aunque en Moderación (admin) la foto de YAUTIA sí se ve. Investiga la URL o la
  variante (?variant=thumbnail), los permisos de Supabase Storage y el error 404 que aparece
  en consola en /productos, y corrígelo.
- En móvil el catálogo es una sola columna de ~8.400 px de alto.
- El formulario de filtros con 6 campos y el botón «Buscar» ocupa toda la parte superior.
- «Página 1 · 1 páginas» aparece aunque solo haya una página.
- «Presentación: Unidad · 1 piezas»: pluralización y formato de dinero mal.

Tareas:
1. ProductCard nueva:
   - Imagen aspect-ratio 4/3 con object-fit: cover y fondo difuminado de la propia imagen
     para fotos verticales.
   - Placeholder pixel por categoría si no hay imagen o falla (onError).
   - Nombre (2 líneas máx.), productor con sello verificado y provincia con icono.
   - Precio en pastilla ocre «RD$1,500.00 / saco» como en el mockup 01.
   - Badge de disponibilidad con color (Disponible, Pocas unidades bajo umbral, Agotado).
   - Botón rápido «Agregar» (accent) con feedback: el icono vuela al carrito, toast y
     bump del badge.
   - Corazón «Guardar» (la sección Guardados existe pero no se ve cómo guardar).
   - Hover: elevación + leve zoom de la imagen.
   - Misma altura en toda la fila; descripción con line-clamp de 2 líneas.
2. Layout: escritorio con barra lateral de filtros fija (búsqueda, provincia con la lista de
   las 32, categoría, precio mín./máx. con slider o inputs, disponibilidad) y rejilla de 3–4
   columnas. Móvil con botón «Filtros (n)» que abre un bottom sheet y rejilla de 2 columnas.
3. Filtros vivos con debounce (sin botón «Buscar» obligatorio), chips de filtros activos que
   se pueden quitar, orden (Más recientes, Precio ↑, Precio ↓) y el contador «11 productos»
   junto al orden.
4. Estados: skeleton de tarjetas al cargar, EmptyState ilustrado cuando no hay resultados con
   «Limpiar filtros», y paginación oculta si solo hay una página (o «Cargar más» con scroll
   infinito accesible).
5. Usa formatMoney() y pluralize() de las reglas comunes.
6. Nombres en MAYÚSCULAS («BATATA ROJA», «PLATANO FIA»): no alteres los datos. En el editor
   del productor (Prompt 8) añade un aviso amable con un botón «Usar mayúsculas normales».
```

---

## Prompt 5 · Detalle de producto (rediseño a dos columnas)

```text
Problemas vistos:
- Columna única estrecha con la foto pequeña (320 px) y mucho espacio vacío a la derecha.
- Precio y CTA perdidos entre párrafos.
- Botón «Actualizar disponibilidad» manual y gigante.
- El selector de cantidad se parte en 2 líneas en móvil.
- En escritorio hay «Comprar ahora» + «Agregar al carrito»; en móvil solo aparece «Agregar».
- Las reseñas son una lista con viñeta.
- Breadcrumb a la derecha.

Rediseño (referencia: design/screens/02-detalle-producto.png):
1. Escritorio a 2 columnas: izquierda, galería grande (imagen principal 4/3, miniaturas,
   swipe, lightbox con teclado); derecha, panel de compra fijo (sticky):
   - Badge de estado y categoría, nombre, «Cultivado por <finca> ✓ · Provincia».
   - Precio grande «RD$1,500.00 / saco» y presentación «Saco de 600 piezas».
   - Existencias con barra visual.
   - Control de cantidad unificado con mínimo y máximo y «Total: RD$3,000.00» calculado en
     vivo.
   - «Comprar ahora» (primary) y «Agregar al carrito» (accent) del mismo tamaño, con
     feedback.
   - Nota «Retiro en finca o entrega según el productor».
2. Disponibilidad automática: sustituye el botón por un indicador «Actualizado hace 10 s» con
   un punto que late suavemente, y deja un botón de icono para refrescar. El sondeo ya existe
   (public-poller).
3. Tarjeta del productor: avatar, nombre, sello, provincia, valoración, «Ver perfil» y
   botones «WhatsApp» y «Llamar» si hay contacto público.
4. Reseñas: resumen con estrellas visuales y desglose por número de estrellas, tarjetas de
   reseña con avatar de iniciales, título, fecha es-DO y texto.
5. «Más de esta finca»: carrusel de productos del mismo productor.
6. Móvil: galería a pantalla completa de ancho y barra inferior fija con precio, cantidad y
   «Agregar» (que no tape contenido) y «Comprar ahora» accesible. Comprueba por qué «Comprar
   ahora» no aparece en móvil y unifica el comportamiento.
```

---

## Prompt 6 · Productores: listado y perfil público

```text
Problemas vistos:
- /productores: tarjetas con fotos de proporciones distintas; la de ANTONIO VENDE BUENO tiene
  un hueco blanco de ~200 px.
- Botón grande «Actualizar productores» y enlace «Inicio» suelto a la derecha.
- /productores/[id]: la tarjeta del perfil deja ~200 px en blanco cuando no hay foto; nombre,
  ubicación y valoración sin jerarquía; el catálogo es una tarjeta única de ancho completo.

Tareas:
1. Listado: tarjetas iguales (portada 16/9 cover o placeholder de valle pixel con iniciales),
   avatar superpuesto, nombre con sello, provincia, valoración y nº de productos (si la API lo
   da), y botón «Ver finca». Filtro por provincia y búsqueda por nombre. Actualización
   automática con indicador discreto en lugar del botón grande.
2. Perfil público rediseñado:
   - Portada ancha (foto de la finca o valle pixel) y avatar circular superpuesto.
   - Nombre + sello verificado + provincia + «Miembro desde» (si existe el dato) +
     valoración.
   - Botones de contacto: WhatsApp, llamar y «Escribir» si el chat aplica.
   - Pestañas «Productos», «Sobre la finca» y «Reseñas».
   - Rejilla de ProductCard.
3. Descripción vacía: en vez de «Este productor aún no añadió una descripción.», un
   EmptyState amable.
```

---

## Prompt 7 · Carrito y confirmación de compra

```text
Problemas vistos:
- Carrito sin miniaturas de producto.
- Cada línea exige «Guardar cantidad» (que además parece desactivado) y el selector − / +
  repite flechas.
- Subtotal y «Revisar compra» pequeños dentro de la tarjeta; el total suelto abajo.
- ERROR GRAVE: «Confirmar compra» muestra «Pago simulado · no se realizará ningún cobro» a
  usuarios reales (render.yaml tiene SHOPPING_DEMO_ENABLED='true').
- «Reservar por 15 minutos» no explica qué pasa después.
- No hay pasos visibles.

Tareas:
1. Carrito agrupado por productor, con línea por producto: miniatura, nombre, precio por
   unidad, control de cantidad que guarda solo (debounce + toast «Cantidad actualizada»),
   importe y «Quitar» (danger-ghost) con toast «Deshacer».
2. Resumen fijo a la derecha en escritorio (abajo en móvil) por productor: subtotal, retiro o
   entrega y total, con formatMoney().
3. Checkout con indicador de pasos: Carrito → Entrega → Confirmar. Paso Entrega con las
   modalidades reales del productor (retiro en finca, entrega). Si hay entrega: provincia,
   municipio o sector, referencia («frente al colmado…») y teléfono con máscara
   809/829/849.
4. CTA claro: «Reservar y confirmar pedido», con explicación de la reserva de 15 minutos y
   un contador visible.
5. Demo: NO muestres «Pago simulado» como texto plano al público. Si el modo demo sigue
   activo, muéstralo como una cinta discreta «Modo demostración» solo cuando
   SHOPPING_DEMO_ENABLED sea verdadero, y pregunta al usuario si debe desactivarse en
   producción.
6. Pantalla de éxito animada (brote pixel que crece) con número de pedido legible, próximos
   pasos y «Escribir al productor».
7. Carrito vacío: ilustración pixel + «Ir al mercado».
```

---

## Prompt 8 · Panel del productor (rediseño de panel con menú lateral)

```text
Problemas vistos:
- Panel con 6 accesos rápidos del mismo peso.
- Selector «Período de ventas» sin gráfico.
- Métricas dentro de una tarjeta anidada.
- ERROR GRAVE: el texto «Ventas de la demostración» aparece en producción.
- Mis productos: cada tarjeta tiene ~6 controles apilados (Ver, Editar, «Ocultar» en verde
  principal, Dar de baja, selector de stock que se parte).
- Pedidos: filtros con select y campo de fecha nativos sin estilo; los estados son 5 chips
  casi iguales; el historial repite lo mismo.
- Accesibilidad: el enlace «Ver pedido» se lee con el UUID completo
  («Ver pedido 5efb1c44-…»).
- Perfil: el input de archivo «Seleccionar archivo Si…» se corta y se SOLAPA con la columna
  derecha.
- Nuevo producto: dos avisos verdes seguidos al inicio, subida de imágenes nativa y vista
  previa al final de la página.
- Entregas: «Quitar modalidad» parece desactivado.
- Cotizaciones vacía sin explicación.

Rediseño (referencia: design/screens/03-panel-productor.png):
1. Layout de panel: menú lateral verde bosque en escritorio (Resumen, Productos, Pedidos con
   badge, Mensajes con badge, Entregas y retiro, Cotizaciones, Perfil, «Ver mi perfil
   público») y tab bar inferior en móvil.
2. Resumen: KPI en tarjetas (productos activos, agotados, pedidos pendientes, ventas del
   periodo con formatMoney), gráfico de barras ligero (SVG o CSS) para el periodo
   seleccionado, «Productos más pedidos» con miniatura y una lista «Requiere atención»
   (pedidos por confirmar, stock bajo). Cambia «Ventas de la demostración» por «Ventas» y
   marca el modo demo solo con la cinta del Prompt 7.
3. Mis productos: vista de tabla en escritorio y lista compacta en móvil (miniatura, nombre,
   precio, stock editable en línea, estado con color) con un menú «⋯» (Ver, Editar, Ocultar,
   Dar de baja con confirmación en Modal). Edición en Drawer lateral como en el mockup.
4. Editor de producto: zona de arrastrar y soltar con miniaturas, reordenar (la primera es
   portada) y barra de progreso; validación en línea; vista previa «Así se verá en el
   mercado» fija a la derecha en escritorio, que se actualiza mientras se escribe; un único
   aviso combinado. Mantén las reglas de imagen (1–5, JPG/PNG/WebP, 5 MB, 20 MP).
5. Pedidos: pestañas con contador (Todos, En curso, Historial), filtros estilizados, tarjetas
   con cliente, fecha es-DO, líneas y total. Nombre accesible del enlace: «Ver pedido de
   <cliente> del <fecha>».
6. Detalle del pedido: línea de tiempo horizontal (vertical en móvil) Pendiente →
   Confirmado → En preparación → Listo para retiro → Entregado, con paso actual resaltado,
   fechas y botón de la siguiente acción del productor (primary). Quita la lista duplicada del
   historial.
7. Mensajes y chat: lista de conversaciones con avatar, último mensaje, hora y punto de no
   leído; chat con burbujas, separadores por día, campo fijo abajo y estado «Pedido cerrado»
   como banner.
8. Perfil: rejilla corregida (sin solapamientos), subida de foto con vista previa circular,
   contacto público con máscara de teléfono dominicano y casilla «Tiene WhatsApp», provincia
   desde la lista oficial + municipio o sector.
9. Entregas y cotizaciones: botones con semántica (Añadir = secondary, Guardar = primary,
   Quitar = danger-outline) y EmptyState explicativo en Cotizaciones («Aquí verás las
   solicitudes de compra por volumen de colmados y mayoristas»).
```

---

## Prompt 9 · Panel de administración

```text
Problemas vistos:
- La ficha «Revisar: <productor>» aparece DEBAJO de toda la lista; hay que hacer scroll para
  encontrarla.
- «Página 1 · 0 páginas» cuando no hay resultados.
- «Ocultar producto» en verde principal y un textarea de motivo por cada producto (lista
  eterna).
- Usuarios sin búsqueda ni filtros y con fechas largas.
- ERROR: /notificaciones muestra «Acceso restringido · Entra con tu cuenta de cliente» al
  administrador y al productor (callejón sin salida). Muestra las notificaciones del rol
  correspondiente u oculta el enlace.
- Sin resumen ni contadores.

Rediseño (referencia: design/screens/04-panel-administracion.png):
1. Layout con menú lateral (Productores, Productos, Usuarios) y tab bar en móvil.
2. Productores: pestañas con contador (Pendientes, Aprobados, Rechazados, Suspendidos) y una
   tabla (finca, provincia, representante, estado con color, «Revisar»). La revisión se
   abre en Modal o Drawer encima de la lista: portada, avatar, datos, descripción, contacto,
   productos y acciones en el pie (Rechazar = danger-outline, Suspender = warning, Aprobar =
   primary) con motivo obligatorio cuando aplique.
3. Productos: tabla compacta con miniatura, productor, precio, estado y menú «⋯». «Ocultar»
   abre un Modal con el motivo (danger).
4. Usuarios: búsqueda, filtro por rol y estado, tabla con avatar de iniciales, rol con color
   y fecha corta es-DO («10 nov 2026»).
5. Resumen con KPI reales: pendientes de aprobación, productores activos, productos ocultos,
   usuarios nuevos.
6. «Mi cuenta» del admin: accesos agrupados y coherentes (no la mezcla actual de botones
   rellenos y blancos).
7. Paginación: «Página X de Y», oculta si Y ≤ 1, y «Sin resultados» con EmptyState.
```

---

## Prompt 10 · Cuenta del cliente, pedidos, notificaciones y guardados

```text
Problemas vistos:
- «Mi cuenta» con 8 botones mezclados (verde relleno y blanco) sin agrupación.
- «Guardar nombre» parece desactivado.
- Mis pedidos con filtros nativos sin estilo.
- Notificaciones: cada una con dos botones verdes grandes («Abrir», «Marcar como leída»),
  sin punto de no leído ni agrupación.
- Guardados vacío: solo «Nada guardado.» + «Actualizar».

Tareas:
1. Mi cuenta como panel: cabecera con avatar de iniciales, nombre y rol; tarjetas de
   accesos con icono pixel, título y contador (Pedidos en curso, Mensajes sin leer, Guardados,
   Carrito); edición del nombre en línea con guardado y toast.
2. Mis pedidos: mismas pestañas, filtros, tarjetas y línea de tiempo que el productor, con la
   acción del cliente (Escribir al productor, Dejar reseña tras la entrega con estrellas
   interactivas).
3. Notificaciones: lista agrupada por día (Hoy, Ayer, fecha), icono por tipo, punto de no
   leído, toda la fila clicable, «Marcar todas como leídas» arriba y acción secundaria con un
   icono discreto.
4. Guardados: rejilla de ProductCard con el corazón activo y EmptyState «Guarda productos
   con ♡ para encontrarlos rápido» + «Ir al mercado».
5. Quita los botones manuales «Actualizar…» donde ya haya sondeo automático; deja indicador
   + botón de icono.
```

---

## Prompt 11 · Registro, inicio de sesión y recuperación

```text
Estado: el registro con personajes ilustrados (productor y cliente) es muy bueno y se
conserva. Problemas: los personajes miden ~550 px y empujan la elección por debajo de la
primera pantalla en portátiles; no parecen tarjetas seleccionables (no hay borde, hover ni
estado elegido); en móvil hay que hacer mucho scroll.

Tareas:
1. Elección de rol como dos tarjetas grandes clicables (personaje + título + 3 ventajas cortas
   con check), con hover (elevación, el personaje se anima un poco), seleccionada (borde
   primary + check) y teclado. Altura total dentro de la primera pantalla a 1366×768.
2. Registro por pasos con barra de progreso (Rol → Datos → Finca, si es productor → Listo).
3. Campos: mostrar u ocultar contraseña, medidor de fortaleza, validación en línea con
   espacio reservado para errores, teléfono con máscara dominicana y provincia desde la
   lista oficial.
4. Iniciar sesión: tarjeta centrada con ilustración pixel lateral en escritorio, «¿Olvidaste
   tu contraseña?» visible, botón con estado de carga sin cambio de tamaño y errores
   amables.
5. Estados de éxito con animación (brote pixel) y CTA siguiente.
```

---

## Prompt 12 · Microinteracciones, rendimiento y estados globales

```text
Tareas:
1. Transiciones entre páginas: usa la API que documente Next 16 (View Transitions, si está
   soportada; si no, un fundido suave en el layout). Sin parpadeos.
2. loading.tsx con skeletons por pantalla (no un spinner genérico). Render Free tarda ~13 s
   en despertar: muestra una pantalla de carga con la marca («Despertando el servidor…»,
   árbol pixel animado) si la primera respuesta tarda más de 2 s.
3. Toasts globales para guardar, añadir, quitar y errores de red, con «Reintentar».
4. Consola: en cada página de visitante aparece un error 401 (comprobación de sesión
   anónima) y un 404 en /productos. Silencia el 401 esperado (el endpoint de sesión debería
   responder 200 con session: null o el cliente no debe registrarlo como error) y corrige el
   404.
5. Imágenes: todas usan unoptimized. Define tamaños (sizes), lazy loading, placeholder
   difuminado y dimensiones fijas para evitar saltos de layout (CLS).
6. Accesibilidad: contraste AA de los textos grises claros, foco visible en todo, nombres
   accesibles sin UUID, alt descriptivos y orden de tabulación en los Drawer y Modal.
7. Objetivos de Lighthouse en móvil: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥
   95, CLS < 0,1. Informa los valores reales antes y después.
```

---

## Prompt 13 · QA visual final de todas las pantallas

```text
Crea scripts/qa-visual.mjs (Playwright con Edge, channel 'msedge') que:
1. Recorra todas las rutas públicas y, con cuentas de PRUEBA locales sacadas de los seeds del
   proyecto (nunca credenciales reales ni de producción), las de cliente, productor y
   administrador, a 375, 768, 1024 y 1440 px.
2. Por cada pantalla: captura de página completa; scroll horizontal; elementos interactivos
   que se intersectan; objetivos < 44 px; textos cortados (scrollWidth > clientWidth en
   botones y etiquetas); imágenes rotas (naturalWidth === 0); errores de consola.
3. Genere docs/qa/<fecha>/informe.md con una tabla de fallos por pantalla y las capturas
   enlazadas.
Ejecuta el script sobre la app local (localhost) y corrige lo que encuentre. Usa las skills
design:design-critique y design:accessibility-review sobre las capturas. Entrega el informe
para la revisión visual del usuario; no declares aprobado el diseño.
```

---

## Resumen de errores graves encontrados

| #   | Error                                                                                                                  | Prompt    |
| --- | ---------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `main` va 34 commits por detrás de lo publicado en Render; el trabajo vive en ramas `codex/*` y worktrees en `.local/` | 0         |
| 2   | La documentación apunta a `agroconecta-2026.web.app`, que devuelve 404                                                 | 0         |
| 3   | Claves de Supabase en `.txt` en la raíz, ignoradas solo localmente                                                     | 0         |
| 4   | Imágenes en blanco en el catálogo público (Sandía, YAUTÍA) aunque existen; 404 en consola                              | 4, 12     |
| 5   | «Pago simulado» y «Ventas de la demostración» visibles en producción                                                   | 7, 8      |
| 6   | El input de archivo del perfil del productor se corta y se solapa                                                      | 8         |
| 7   | El selector − / + se parte en dos líneas y empuja el contenido; iconos duplicados                                      | 1         |
| 8   | Acciones destructivas («Ocultar», «Dar de baja») en verde principal                                                    | 1, 8, 9   |
| 9   | Botones activos que parecen desactivados («Guardar nombre», «Guardar cantidad», «Quitar modalidad»)                    | 1         |
| 10  | La revisión de productor del admin aparece debajo de la lista                                                          | 9         |
| 11  | /notificaciones bloquea al admin y al productor con «Entra con tu cuenta de cliente»                                   | 9         |
| 12  | «Página 1 · 0 páginas» y paginación visible con una sola página                                                        | 4, 9      |
| 13  | Dinero sin separador de miles y plurales incorrectos («1 piezas», «4 Saco»)                                            | Reglas, 4 |
| 14  | Cabecera de 3 filas en móvil y de 2 en tableta                                                                         | 2         |
| 15  | «Ver pedido» con el UUID como nombre accesible                                                                         | 8         |
| 16  | En móvil desaparece «Comprar ahora» del detalle de producto                                                            | 5         |
| 17  | Error 401 en consola en cada visita anónima                                                                            | 12        |
