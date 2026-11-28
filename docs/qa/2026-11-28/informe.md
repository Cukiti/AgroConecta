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

## Prompt 2 · Punto de reanudación

Primer criterio pendiente: registrar en el navegador integrado la cabecera del bloque anterior con sesiones de visitante, cliente, productor y administrador, incluido el menú de accesibilidad al 200 %.
