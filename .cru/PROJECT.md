# AgroConecta

**Demo (2026-11-11):** la página principal sirve `9ef396b` en la revisión `agroconecta-click-9ef396b-0a372586`, con el 100 % del tráfico. Crear cuenta se elige en los personajes y sigue por pasos. El inicio de sesión no muestra personajes.

**Siguiente (2026-11-11):** T-053 afina la flotación y el resalte de los personajes. Spec: `specs/escenario-roles.md`.

**Compras del prototipo (2026-11-05):** T-029 a T-031 publicadas con el modo demo habilitado. El recorrido abarca panel del productor, catálogo, carrito, pago simulado y seguimiento hasta el retiro. Se verificó de extremo a extremo con Firestore de ensayo y Edge. [Especificación de compras](specs/panel-productores-y-compras.md) · [Evidencia de pedidos](evidence/t031-pedidos.md)

**Estado de la demo (2026-11-05):** la revisión pública `agroconecta-click-51d0d18-384931c3` recibe todo el tráfico. La portada canónica devuelve 200 y `private, no-store`. T-033 y T-034 están comprobadas en local. T-016 sigue abierta para revisión visual, revisión de otro integrante y aceptación. Los candidatos anteriores que se describen más abajo forman parte del historial. [Entrega técnica](../docs/entrega-sprint-1.md)

**Criterio de alcance vigente (2026-11-05): prototipo de presentación con lo básico funcionando.** Priorizar claridad de la idea, aspecto visual y estabilidad de los recorridos de demo; conservar lo avanzado, sin ampliar hacia un producto completo o garantías de producción por iniciativa propia. [Acuerdo de alcance](specs/alcance-prototipo.md). Este criterio guía las siguientes tareas y no implica rehacer lo que el usuario considera bien encaminado.

- Nombre: AgroConecta (nombre de la carpeta); «MarketPlace de Productores» en la documentación. Nombre público pendiente de confirmar.
- Tipo: plataforma web responsive de comercialización agrícola; confirmada por el usuario el 2026-11-04, sin imposiciones de stack.
- Stack: Next.js/React/TypeScript, API NestJS/Node.js y contratos Zod. T-013 migra la nube a Firestore/Cloud Storage por petición expresa; PostgreSQL/Prisma se conserva como backend local de referencia y regresión. Publicación actual en Render Free (Docker, Next+Nest) con Supabase Free (PostgreSQL y bucket privado) desde el 23-nov-2026; Firebase/Cloud Run retirado (404). Código/CI GitHub; rama de trabajo y despliegue `main` desde el 27-nov-2026.
- Estado 2026-11-27: demo en https://agroconecta-r69f.onrender.com/ (T-058/T-059/T-060); `main` adelantado a 299e697; mejora visual premium planificada en docs/prompts/mejora-visual-premium.md.
- Fase (histórica, previa a Render): T-013 completada: https://agroconecta-2026.web.app publicada y comprobada con Firestore/Storage reales; código en GitHub privado y CI aprobada. T-014 completada: SMTP Brevo real, recuperación verificada y administrador Cukiti con contraseña propia y acceso comprobados; T-015/B7 completada en su alcance automatizado local, con matriz de 69 criterios y dos correcciones de UI; T-016/B8 en curso: PR #1 borrador, CI Linux del candidato aprobada y preview HTTPS disponible; pendientes revisiones/aceptación de la DoD. T-012/B6 conserva su evidencia local histórica (máximos catálogo 2010 ms, detalle 1893 ms); no acredita SLA de nube. B8 y revisión visual del usuario pendientes; matriz y brechas de compatibilidad/contraste en evidence/b7-matriz.md. Las correcciones B7 se desplegaron inicialmente en el canal b8-review.
- Entrega visual anterior: preview b8-review actualizado con código 8d9697c, CI Linux aprobada, revisión agroconecta-b8-review-00002-hb7 y smoke HTTPS/arte comprobados; vence 2026-11-12 08:15 Santo Domingo. PR #1 sigue borrador; live/secretos/datos existentes conservados. T-016 permanece en curso por revisión y aceptación humanas.
- Revisión técnica adicional: incompleto de contraste del inicio clasificado como marcador decorativo; colores de textos/hover/foco comprobados en los cuatro motores (evidence/b8-contraste.md). No reemplaza revisión visual/DoD. Propuesta de creación interactiva de administradores cancelada por el usuario antes de implementar; se conserva el mecanismo actual.
- Nueva petición: fondos/ambiente especificados con tres imágenes en design/backgrounds (T-022), sin fondo elegido o aplicado. T-023 corrige navegación Revisar/Usuarios/Productores y reapertura tras filtro/historial, con reproducción previa y cuatro motores aprobados. La entrega de ese arreglo al preview sigue dentro de T-016.
- Acuerdo previo histórico: A jardín en márgenes fue elegida inicialmente; luego el usuario seleccionó B Valle al amanecer, lo que sustituye A como dirección vigente. T-023/T-024 están en preview con código 6800fbe / revisión agroconecta-b8-review-00004-8pv / Hosting 5b6650754d609e78; CI 42068450093/42068460568 y lectura HTTPS aprobadas; expira 2026-11-12 13:02 UTC (09:02 Santo Domingo). En ese momento, producción conservaba Hosting 704f4e919215e67b. T-016 permanece abierto para revisión/aceptación humanas y demás brechas B7/B8.
- Fecha de inicio del seguimiento: 2026-11-04 (America/Santo_Domingo).
- Tareas: `.cru/TASKS.md`
- Bitácora: `.cru/LOG.md`
- Verificación de T-006: contratos, HTTP y PostgreSQL temporal aprobados; Prisma validate/generate, typecheck, lint y build API/web correctos. No se aplicó la migración al desarrollo ni se verificaron UI funcional, correo, roles de endpoints futuros o SLA de actualización.
- Preferencia vigente de revisión: no usar Cowork para revisiones visuales; el usuario las realizará. El agente puede revisar código y ejecutar pruebas automatizadas, HTTP, base aislada, tipos, lint y compilación. No declarar aprobada una revisión visual, compatibilidad o DoD por estos resultados.

## Objetivo

Nueva dirección visual solicitada el 2026-11-05: identidad pixel art animada creada con Aseprite, árbol que crece por la esquina del inicio e iconos para todos los botones actuales. T-017 especificada en [pixel-art-animado](specs/pixel-art-animado.md); propuestas de estilo no equivalen a aprobación visual. T-018/T-019/T-020 planificadas; sin gráficos, código o despliegue por esta operación spec. T-016/B8 y sus validaciones pendientes se conservan.

Actualización T-018: muestra creada en `design/aseprite/`, cinco originales editables/66 frames, exportaciones y mesa local `review/index.html`. Verificación técnica aprobada; revisión estética del usuario pendiente antes de T-019. La aplicación y sus despliegues no se modificaron.

T-021 sustituye el árbol de esa muestra según referencias/corrección del usuario: `tree-corner-v2.aseprite`, tronco y raíces ya formados y fijos, copa orgánica con textura y solo brisa de follaje (13 frames incluido reposo). Muestra anterior archivada, visor actualizado; revisión visual aún pendiente. Los otros iconos conservan su versión inicial.

Refinamiento posterior T-021: recurso activo `tree-corner-v3.aseprite`, con tronco más ancho/curvo, raíces extendidas, corteza y sombras de contacto/suelo; cuatro capas y misma brisa de follaje. V2 archivada antes de actualizar visor/exports. Verificación técnica aprobada; aceptación estética pendiente.

El usuario acepta V3 («Ok me gusta continua»). T-019 completa 28 familias/56 variantes Aseprite y árbol móvil 96×80, con originales/exports/visor en `design/aseprite/kit/` y verificación técnica aprobada. La aceptación comunicada es del árbol; la revisión estética del kit nuevo permanece abierta. Siguiente T-020: integrar los recursos y comprobar controles reales. No se modificó o desplegó la aplicación en T-019; B8 sigue con sus pendientes humanos.

T-020 integrada y verificada localmente: árbol responsive y emblema, 77 puntos de uso de iconos en controles, PNG/atlas con foco/estados reales y movimiento reducido. Tipos/lint/build, cuatro motores con Firestore demo/SMTP RAM y comprobación específica de fallback/SSR/recursos/anchuras aprobados. Evidencia en evidence/t020-integracion.md y capturas públicas del inicio. Revisión visual del usuario y límites B7/B8 conservados. Sin commit, push o despliegue: la web viva y el preview previo no incluyen aún el cambio visual.

Conectar productores agrícolas con compradores individuales y mayoristas. Los productores administran su perfil, catálogo e inventario; los clientes exploran, compran y siguen pedidos. La documentación también contempla administración, pagos, entregas, notificaciones, historial, reseñas, estadísticas y chat.

## Fuente y conservación del seguimiento

Fuente: [Documentación del Proyecto MarketPlace de Productores.docx](../Documentación%20del%20Proyecto%20MarketPlace%20de%20Productores.docx), versión 2.0, equipo BackUpFront.

- Secciones 3 y 4: 22 requisitos funcionales con sus HU y 10 requisitos no funcionales; criterios de aceptación originales.
- Secciones 5 a 7: Product Backlog de 38 elementos, planificación y Sprint Backlog. Se conservan allí las prioridades, estimaciones, asignaciones y estados originales; no se copian como un segundo backlog en TASKS.md.
- Sección 8: Definition of Done del producto.
- Sección 10: actas de Daily Scrum 1 y 2, fechadas 22 y 29 de octubre de 2026; son resultados comunicados por la documentación, no comprobaciones realizadas por el agente.
- Anexo A: correcciones y confirmaciones pendientes.

Al iniciar T-001 no existían `.cru/`, `docs/`, README ni AGENTS.md aplicables en el proyecto o sus directorios ascendentes inspeccionados. Al retomar T-003 sí existen README, manifiestos, scripts, configuración de VS Code y una base en `apps/web` y `apps/api`, además de instrucciones específicas en `apps/web/AGENTS.md`. En ese momento Git indicaba que no era un repositorio; T-013 ya lo inicializó y publicó en Cukiti/AgroConecta privado. TASKS.md registra preparación y continuidad de Real Use; LOG.md registra sesiones nuevas. El Word conserva el seguimiento histórico y el backlog de producto. Los estados «Por iniciar» del documento no demuestran trabajo implementado ni autorizan ejecutarlo.

La base original tenía solo `/`, `GET /health` y `DevelopmentMarker`. T-006 añadió persistencia/contratos; T-007/T-008 identidad/recuperación; T-009 perfil/admin/media; T-010 productos/categorías/unidades/moderación; T-011 las cuatro lecturas públicas. T-012 añade actualización automática en esas vistas y pruebas de navegador sin interfaz. Las 28 operaciones B0 registradas y el ensayo local no equivalen a historias o DoD completas. Diagnóstico/dos migraciones conservados; B1 a B6 sin cambio de schema.

## Alcance documentado y responsables

Asignaciones de la fuente, solo como historia del documento: KP (Karolyn Paulino), HU-01 a HU-05; AC (Anderson Carrasco), HU-06 a HU-10 y HU-22; DS (Daniela Soriano), HU-11 a HU-15; FR (Frainer Ruíz), HU-16 a HU-20; JS (Joenny Soriano), configuración, administración HU-21, GitHub y despliegue.

Desde el 2026-11-10 esas asignaciones no gobiernan el trabajo. Anderson continúa el prototipo solo. Otro integrante, un Product Owner y el merge a `develop` no son requisito para implementar, revisar ni publicar.

## Hitos del producto según el documento

Las fechas están por definir. Las 231 h totales (90 h, 71 h y 70 h) son estimaciones documentales pendientes de Planning Poker, no compromisos de esta sesión.

1. Sprint 1: base del proyecto, prototipos, modelo de datos, autenticación HU-01 a HU-03, exploración HU-04 y HU-05, detalle y gestión del productor HU-06 a HU-09 y administración HU-21. Incluye investigación del proveedor de pagos y pruebas de usabilidad y compatibilidad.
2. Sprint 2: búsqueda HU-10, carrito HU-11, pagos HU-12, gestión y seguimiento HU-14 y HU-15, notificaciones HU-16 y entregas HU-22; integración carrito-pago-pedido y optimización de imágenes.
3. Sprint 3: mayoreo HU-13, historial HU-17, reseñas HU-18, estadísticas HU-19 y chat HU-20; seguridad, responsive, rendimiento, despliegue, documentación y demo.

## Hito documental completado y límite de su resultado

Preparada una especificación revisable del Sprint 1 con plataforma y alcance acordados, decisiones abiertas explícitas, flujos, permisos, datos, dependencias y comprobaciones para HU-01 a HU-09 y HU-21 parcial. T-004 añadió cobertura de los 69 criterios originales, acuerdos, RNF y DoD, con evidencia esperada y orden de implementación. Las tareas documentales están completas en TASKS.md. Esto no equivale a completar las historias del producto, aprobar las propuestas técnicas o autorizar código.

## Acuerdos de T-002 · 2026-11-04

El usuario eligió mantener web responsive con stack sin imposiciones y preparar el Sprint 1 completo del equipo. Para administración respondió «Recomendado», en referencia a la opción propuesta de administración inicial y aplazamiento de pedidos y reseñas. Se conservan las asignaciones originales; el alcance de preparación comprende a todo el equipo, no solo AC. El nombre de trabajo continúa siendo AgroConecta; el nombre público sigue pendiente y no bloquea la especificación.

| Bloque del Sprint 1 | Alcance acordado para preparar | Responsable documental |
| --- | --- | --- |
| Base y diseño | Estructura del proyecto y repositorio, navegación y layout responsive, prototipos previstos y modelo de datos; preparación documental por ahora | JS / DS; prototipos FR / DS; datos FR / DS |
| HU-01 a HU-03 | Registro diferenciado, inicio/cierre y expiración de sesión, recuperación de contraseña y validaciones en servidor | KP |
| HU-04 y HU-05 | Listado público de productores activos y aprobados, perfil y catálogo | KP |
| HU-06 a HU-09 | Detalle, publicación con imágenes/categoría/unidad, perfil propio, edición, inventario y baja lógica | AC |
| HU-21 parcial | Aprobar, rechazar y suspender productores; listar usuarios; ocultar productos; acceso de administrador validado en servidor | JS |
| Preparación y calidad | Investigación del proveedor de pagos para Sprint 2, pruebas de usabilidad/compatibilidad, documentación y requisitos de la DoD | DS / Equipo |

La aprobación inicial de productores depende de HU-21 y debe estar disponible antes de considerar verificada la visibilidad pública de HU-04. Los flujos y reglas se describen en la especificación de T-003; esta tabla no sustituye sus criterios originales.

### Criterios aplazados de HU-21

| Criterio conservado de la fuente | Dependencia | Hito de recuperación |
| --- | --- | --- |
| Consultar pedidos como administrador | Módulos de pedidos, HU-14 y HU-15 | Sprint 2 |
| Ocultar reseñas que incumplan normas | Sistema de reseñas, HU-18 | Sprint 3 |

Estos aplazamientos son el ajuste de alcance acordado frente al Word, que permanece intacto. HU-21 no podrá marcarse completa al cerrar el Sprint 1: solo se verificará su parte entregada. No se crea un segundo backlog ni se elimina ningún criterio.

Quedan fuera de la entrega funcional del Sprint 1: búsqueda avanzada HU-10, carrito/pagos/pedidos, entregas, notificaciones, mayoreo, historial, reseñas, dashboard y chat de los sprints posteriores. La investigación del proveedor de pagos y los prototipos de pantallas futuras previstos en el backlog siguen siendo preparación, no integración o implementación adelantada de esos módulos. Tampoco se incluye una aplicación nativa, publicación en tiendas o funcionamiento offline; cualquier ampliación necesitaría una petición posterior.

## Acuerdos de T-003 · 2026-11-04

- P-01 / D-005: el productor pendiente puede completar su perfil y preparar productos privados; al aprobarse el productor, sus productos preparados válidos se muestran públicamente salvo ocultación o baja lógica.
- P-02 / D-006: catálogos y detalles abiertos se actualizan automáticamente, con objetivo máximo de cinco segundos desde el cambio confirmado. AX-02 de la especificación detalla el ensayo propuesto; no es un resultado ya demostrado.
- P-03 / D-007: moneda única DOP; cantidades decimales para unidades por peso y enteras para docena, saco y otras unidades de venta; sin conversión de moneda o unidades.

La especificación documental está en specs/sprint-1.md. Los detalles de sesiones, límites, archivos, escala decimal y contratos futuros se distinguen como propuestas técnicas. Los acuerdos anteriores no implican aprobación automática de esas propuestas ni validación formal del PO.

## Resultado de T-004 · 2026-11-04

La [especificación del Sprint 1](specs/sprint-1.md) incluye ahora: sección 12, matriz de 69 criterios fuente; sección 13, diez comprobaciones transversales, diez RNF y seis condiciones de DoD; sección 14, registro de resultados y responsables; sección 15, comandos disponibles y límites; sección 16, nueve bloques B0 a B8 por dependencia. Todos los ensayos de producto están previstos, sin ejecutar. HU-21 conserva sus partes aplazadas de pedidos y reseñas.

Los scripts `npm run typecheck`, `npm run build` y `npm run lint` existen y se inspeccionaron; no se ejecutaron por esta edición documental. No hay todavía script de pruebas funcionales. La revisión documental no sustituye ejecución, inspección visual, aceptación del PO ni revisión de otro integrante.

Primer bloque futuro propuesto: B0, revisar datos y contratos, decisiones técnicas y entorno de pruebas, conservando la base actual. No se crean tareas de implementación por terminar la planificación. Si se mantiene la restricción actual, el siguiente trabajo puede concretar B0 documentalmente; comenzar código requiere una instrucción expresa posterior.

## Resultado de T-005 · B0 documental · 2026-11-04

Creado [B0: datos y contratos](specs/b0-datos-contratos.md), que concreta entidades/campos, decimales, estados y propiedad, nueve invariantes, DTO/vistas, operaciones API/errores, sesión/CSRF, media privada, actualización, fixtures y secuencia de migraciones futuras. Visibilidad calculada sustituye el lifecycle genérico de la propuesta inicial; se evita una bandera pública desincronizada. Media controlada y actividad de sesión precisan requisitos ya existentes.

Se eligieron detalles técnicos para revisión (B0-D01 a B0-D07), sin atribuir su elección al usuario ni pedir otra aprobación para cada detalle rutinario. Tres decimales máximos para peso son un límite técnico, no una precisión expresamente elegida por el usuario. El catálogo comercial real, proveedores y validación de propuestas de producto pendientes no se inventan; hay fixtures sintéticos separados.

T-005 completa una especificación adicional, no la implementación B0. Se comprobó coherencia con Sprint 1 y conservación de las fuentes. No hay migración, contratos generados, usuarios de prueba ni servicios nuevos. El siguiente paso funcional sería implementar B0 bajo una nueva petición explícita de código; no abrir más documentación por defecto si no se pide una revisión concreta.

## Resultado de T-006 · B0 implementado · 2026-11-04

- Persistencia: schema Prisma de diez entidades de negocio, enums, FK/índices y migración aditiva `20261104000200_b0_domain` con CHECK personalizados; conserva `DevelopmentMarker` y el historial inicial.
- Contratos: workspace packages/contracts con entradas Zod estrictas, tipos, validación decimal anterior al redondeo, JSON sin claves duplicadas, vistas/serializadores de campos explícitos, reglas puras de visibilidad y catálogo de 28 operaciones futuras. Web/API declaran la dependencia compartida.
- HTTP: configure-http, pipe reutilizable y filtro con error controlado/requestId; rechaza JSON duplicado, inválido o excesivo. No se adelanta B1 mediante endpoints ficticios; health conserva su respuesta diagnóstica.
- Evidencia: seis casos de contratos, cuatro casos HTTP y nueve casos PostgreSQL (Node reporta también sus dos contenedores), todos aprobados. Probados historial desde vacío, upgrade conservando marcador, diferencia schema/base vacía, rollback/constraints y cliente generado. Consumo condicional de token probado desde dos conexiones distintas. Typecheck/lint/build y Prisma correctos.
- Alcance de prueba: HTTP usa una dependencia de health simulada y listener efímero; persistencia usa PostgreSQL real en clúster temporal de puerto/credencial aleatorios. Ningún seed comercial, usuario real o migración en la base de desarrollo existente. README contiene comandos y límites.

B0 está listo para desarrollar B1 sobre sus contratos. Ownership transaccional de media, endpoints/sesiones reales, correo, UI y medición de cinco segundos permanecen en sus bloques funcionales; helpers y pruebas de infraestructura no acreditan su DoD. No se inicia B1 por completar T-006.

## Resultado de T-007 · B1 implementado · 2026-11-04

- API real: registro client/producer con perfil pending transaccional; login, me, logout y actividad. Argon2id, sesiones opacas persistidas, rotación/revocación, inactividad 30 min y máximo ocho horas, bloqueo tras cinco fallos y límites por fuente. Guardas revalidan identidad/rol/estado en servidor; alta de admin solo por CLI interna, sin promover usuarios existentes.
- UI: inicio, registro diferenciado, acceso y cuenta por rol; estados de espera/error/confirmación, expiración y cierre. CSRF en memoria y cookie HttpOnly, sin token en localStorage. Metadatos de vencimiento en AuthResponse; no se muestran pantallas ficticias de catálogo, gestión o recuperación.
- Verificación propia: npm test aprobó seis casos contratos, cuatro HTTP base, nueve persistencia B0 y doce HTTP/CLI B1 (31 casos, 34 reportados por Node contando tres contenedores). Typecheck, lint y build API/web salida 0. Tests B1 usan PostgreSQL real temporal y endpoints reales; rollback mediante fixture SQL, duplicado concurrente, cookie/hash, CSRF/origen, rotación/logout, expiración con reloj controlado, bloqueo, permisos vigentes y CLI.
- Revisión visual: se observó parcialmente registro/acceso de productor pendiente a 360 px antes de la nueva instrucción. Desde D-011 no se continúa Cowork; revisión completa de UI/móvil/teclado/navegadores queda al usuario y no se marca aprobada. Tampoco PO/revisión ajena/despliegue/DoD.
- Datos: pruebas y vista temporal usan bases aisladas; no se aplicaron migraciones o seeds al desarrollo. No se creó admin real. El servidor Next que ya tenía abierto el usuario se conservó; la revisión parcial usó una copia temporal de la web.

Vista temporal para revisión propia: [AgroConecta B1](http://127.0.0.1:63958), activa mientras siga el proceso de preview de esta sesión; datos desechables y separados. Metadatos en `.local/b1-preview.json`; proceso de terminal 49165. El helper espera `.local/b1-preview-stop` para cerrar sus servidores y retirar su clúster verificado. Un directorio temporal del primer arranque fallido quedó intacto porque la revisión automática bloqueó su limpieza; no se reintentó con otro mecanismo.

Siguiente bloque recomendado: B2, recuperación de contraseña, definiendo proveedor/buzón de pruebas antes de acreditar entrega. La revisión visual queda al usuario también en futuras tareas, salvo que cambie expresamente esta preferencia.

## Stack recomendado para el alcance acordado

Esta es la recomendación R-001 formulada en T-002, no una elección expresamente confirmada por el usuario en ese momento. Al retomar T-003 se encontró una base que ya usa esta combinación; los manifiestos declaran Next.js 16.4.5, NestJS ^12.3.3, Prisma 7.10.1 y Node >=24.11 <25. Son versiones observadas, no actualizadas ni validadas por esta especificación. No hay restricciones declaradas; tampoco se conoce la experiencia concreta del equipo.

| Capa | Recomendación | Motivo y límite |
| --- | --- | --- |
| Interfaz | Next.js con React y TypeScript; CSS adaptable | Sirve catálogo público y paneles interactivos. Su renderizado en servidor y metadatos permiten preparar el catálogo para el SEO previsto en Sprint 3; no garantizan posicionamiento ni rendimiento por sí solos. |
| API | NestJS con TypeScript sobre Node.js, API REST modular única | Permite organizar acceso, productores, productos y administración por módulos, con autorización central y reglas de propiedad en servidor. Mantiene lenguaje común con el frontend. |
| Datos | PostgreSQL con Prisma | Modelo relacional para usuarios, productores y productos; migraciones y consultas mantenibles. Las transacciones sirven para pedidos e inventario futuros; evitar sobreventa requerirá además diseñar concurrencia y pruebas en Sprint 2. |
| Correo e imágenes | Adaptadores en la API para correo de recuperación y almacenamiento de imágenes | Son necesarios para HU-03, HU-07 y HU-08; proveedor y presupuesto pendientes. No se contrata ni se crea ningún servicio en esta tarea. |

Separación propuesta: frontend Next.js consume la API; NestJS concentra persistencia, permisos y reglas de negocio; PostgreSQL es accesible desde la API. Evitar duplicar esas reglas en rutas de Next.js. Un backend modular basta para el alcance; no se proponen microservicios. La estrategia de sesiones, hash, límites de acceso, correo e imágenes se concreta como propuesta técnica en la especificación de T-003.

El coste de esta elección es aprender y operar dos aplicaciones y una base de datos. La estimación original de 90 h no queda validada por recomendar el stack. Si el equipo domina otra tecnología, debe revisarse esta recomendación antes de implementar. Una SPA con React y Vite sería una alternativa más sencilla para un frontend solo cliente, pero habría que resolver expresamente el renderizado/indexación del catálogo público; recomiendo Next.js considerando el SEO ya previsto en el backlog. No se ha elegido alojamiento ni asumido un plan gratuito.

Fundamentos consultados el 2026-11-04: [React y elección de framework](https://react.dev/learn/creating-a-react-app), [componentes de servidor y cliente de Next.js](https://nextjs.org/docs/app/getting-started/server-and-client-components), [metadatos de Next.js](https://nextjs.org/docs/app/getting-started/metadata-and-og-images), [módulos de NestJS](https://docs.nestjs.com/modules), [autorización de NestJS](https://docs.nestjs.com/security/authorization), [transacciones de PostgreSQL](https://www.postgresql.org/docs/current/tutorial-transactions.html) y [transacciones de Prisma](https://www.prisma.io/docs/orm/fundamentals/transactions). La adecuación de esta combinación al proyecto es una valoración técnica del agente.

## Reglas relevantes para la futura especificación

- Los productores nuevos quedan pendientes de aprobación; el listado público solo muestra productores activos y aprobados (HU-04 y HU-21).
- Los permisos y la propiedad de perfiles y productos deben validarse en servidor. La baja de productos es lógica y el inventario no puede ser negativo.
- Los productos incluyen categoría y unidad de medida; su disponibilidad debe reflejar el inventario.
- El carrito agrupa por productor y genera sub-pedidos independientes. Las entregas se calculan por sub-pedido.
- HU-12 propone reserva de stock de 10 a 15 minutos y liberación si no se completa el pago. Proveedor, duración exacta y reglas de reintentos están pendientes de especificación.
- El productor fija mínimos y tramos mayoristas; hay cotización fuera de los tramos. El anexo solicita validación del PO.
- La confirmación de recepción habilita reseñas; HU-18 exige pedidos entregados. Precisar la relación entre ambos eventos antes de implementarla.
- El chat contempla texto e imágenes en tiempo real. WhatsApp es una alternativa provisional documentada si falta tiempo, no una sustitución ya aprobada.

## Verificación futura del producto

La Definition of Done exige criterios validados por el PO, revisión de otro integrante y PR integrado a develop, pruebas en móvil y escritorio y al menos dos navegadores, validaciones y permisos en servidor, ausencia de regresiones, despliegue de pruebas y documentación. Nada de ello se ha ejecutado ni acreditado aquí.

Los RNF proponen: ancho desde 360 px; tareas principales en cinco pasos o menos; catálogo en tres segundos o menos con 4G; últimas dos versiones de Chrome, Firefox, Edge y Safari; HTTPS, hash bcrypt o argon2 y sin almacenar tarjetas; frontend/API/base de datos separados; disponibilidad mensual del 99 %; código modular; transacciones e integridad; accesibilidad con referencia WCAG 2.1 AA. El anexo solicita validar las metas. Hay scripts de pruebas de contratos/HTTP/persistencia B0; no equivalen a suite de endpoints o experiencia funcional del Sprint 1.

## Pendiente de definir

- Nombre público, experiencia concreta del equipo, alojamiento y repositorio remoto. Stack adoptado para B0 por la petición expresa de implementación.
- Identidad del PO y confirmación de Scrum Master; fechas y estimaciones. No se atribuye al usuario el rol de PO por responder estas preguntas.
- Validación del PO de los criterios y ajuste acordado de HU-21; HU-22, mayoreo y metas RNF indicados en el anexo. La aceptación del alcance en este chat no equivale a una validación formal de la DoD.
- Revisión de parámetros técnicos de seguridad descritos en Sprint 1 y B0 antes de la implementación; no se presentan como decisiones de producto ya aceptadas ni como código existente.
- Datos de ubicación/contacto público, proveedores de imágenes y validación de propuestas adicionales de moderación; ciclo de estados/excepciones de pedidos/pagos. Catálogo inicial acordado en D-014 durante B4: Frutas, Vegetales, Granos y Tubérculos; Libra/Quintal por peso y Docena/Saco enteros, sin conversiones. Moneda/cantidades P-03; escala tres decimales por peso sigue elección técnica de B0.
- Proveedor y métodos de pago, reserva exacta, cancelaciones y devoluciones; proveedor/operación de correo de producción y chat. B2 usa SMTP configurable y buzón local real en desarrollo, sin entrega durable.
- Prototipos reales y diagrama: la sección 9 contiene marcadores; el Word no incluye imágenes incrustadas.
- Autenticidad de las actas históricas: el propio anexo solicita revisión por el equipo.

## Fuera del alcance autorizado en esta sesión

- B7/B8, nuevas historias de producto, inicialización de Git o repositorios remotos y aplicación a bases de producción. B0 a B6 autorizados; no se amplía a módulos posteriores por terminar T-012.
- Alterar el Word, migrar o reemplazar su backlog y actas, o marcar historias como realizadas.
- Crear servicios, prototipos externos, cuentas, publicaciones, despliegues, commits o push.

Para retomar: leer especificaciones y última entrada de LOG.md. Siguiente B7, integración/UX/compatibilidad, respetando que la revisión visual corresponde al usuario. No declarar producción, DoD o migraciones de desarrollo por ensayos aislados.

## Resultado de T-008 · B2 implementado · 2026-11-04

- Recuperación: dos endpoints reales con DTO/origen/límites, respuesta pública equivalente y despacho SMTP separado. Token aleatorio de 256 bits, hash SHA-256 persistido, TTL 15 minutos, enlace desde WEB_ORIGIN con fragmento; solicitud posterior revoca enlaces anteriores al despacharse. Fallo SMTP revoca el nuevo enlace y registra solo aviso operativo genérico.
- Cambio: consumo único, Argon2id, incremento de credentialVersion, limpieza de bloqueo de login y revocación de todas las sesiones y enlaces en una transacción con bloqueo de User. Sin sesión automática; páginas de solicitud/restablecimiento, confirmación y acceso desde login.
- Pruebas propias: once casos B2 con HTTP, SMTP real de loopback y PostgreSQL temporal, más siete contratos, cuatro HTTP base, nueve persistencia B0 y doce B1. Total 43 casos, 47 reportados por Node con cuatro contenedores; npm test/typecheck/lint/build salida 0. Buzón CLI comprobado por HTTP y cierre. Word y dos migraciones mantienen SHA-256; sin nueva migración ni cambio al .env existente.
- Correo local: npm run mail:inbox, SMTP 127.0.0.1:1025 y web 127.0.0.1:8025. Mensajes en RAM, sin reenvíos externos. README describe configuración, pruebas manuales y restricciones. Cola de API en memoria acotada, sin persistencia/reintento automático; cierre ordenado probado antes de desconectar Prisma.
- Pendiente: revisión visual/teclado/navegadores del usuario (D-011), SMTP externo y recepción de producción, operación durable/multiinstancia, revisión de otro integrante/PO y DoD completa. T-008 completada a nivel de implementación y pruebas propias; no se marca HU-03 completa en el Word ni se modifica el backlog.

## Resultado de T-009 · B3 implementado · 2026-11-04

- Perfil: GET/PATCH propio por sesión y versión, negocio/descripción/ubicación/contacto público y foto; edición pending/approved y consulta privada con restricciones rejected/suspended. Cambiar texto no aprueba ni reactiva. UI conserva edición ante error/conflicto y confirma al guardar; acceso desde cuenta.
- Admin: usuarios/productores paginados, filtro por estado y revisión por ID, datos explícitos sin credenciales. Aprobación/rechazo/suspensión con motivo cuando corresponde, confirmación UI y evento atómico; transiciones repetidas/incompatibles o versión obsoleta no crean eventos. Revalidación transaccional de sesión/rol/estado y bloqueo User compartido con perfil/credenciales. Rutas web /admin/usuarios, /admin/productores y /admin/productores/[id].
- Media de perfil: carga/entrega real de JPG/PNG/WebP decodificada y reprocesada a WebP sin metadatos, derivados privados en disco local; asociación valida propiedad/propósito/estado/caducidad/exclusividad. Solo foto asociada a aprobado activo admite lectura anónima; quitar/sustituir/suspender retira acceso público. API sin caché ni rutas estáticas al almacenamiento. B4 ampliará purpose=product y operación de archivos; no se implementaron productos.
- Evidencia propia: 14 casos B3 con HTTP/PostgreSQL/archivos reales aislados más regresiones B0 a B2. npm test aprobó 57 casos (62 reportados por Node con cinco contenedores), typecheck/lint/build salida 0. No nueva migración ni cambio .env, cuentas admin reales, seed comercial o proveedor externo. Word y ambas migraciones intactos.
- Límites: revisión visual/teclado/navegadores del usuario pendiente (sin Cowork), integración con catálogo B5 y SLA B6 por comprobar, proveedor/backup/almacenamiento compartido y limpieza de huérfanos pendientes de operación B4/despliegue. Producción exige MEDIA_DIRECTORY privado absoluto; el disco local no acredita esas garantías. HU-08 y HU-21 no marcadas completas ni DoD del equipo acreditada.

## Resultado de T-010 · B4 implementado · 2026-11-04

- Productos: listados/detalle propios, alta con una a cinco imágenes, edición de campos/stock y baja lógica con versión e idempotencia. DOP, precisión exacta por unidad, cero agotado; unidad y dueño inmutables. Pendiente prepara privado, aprobado habilita si no hay moderación/baja, restringidos solo leen. Escrituras revalidan actor/sesión/estado bajo User y se confirman juntas con asociaciones/orden de media.
- Admin: listado de productos con filtros y ocultación con motivo/confirmación/evento atómico; edición propia no levanta ocultación. UI en /productor/productos, /productor/productos/nuevo, /productor/productos/[id]/editar y /admin/productos; cuenta y revisión de productor enlazan gestión real. API ahora implementa 24 de 28 operaciones del contrato; las cuatro lecturas públicas restantes son B5.
- Catálogo D-014: Frutas/Vegetales/Granos/Tubérculos y Libra/Quintal/Docena/Saco sin conversiones, confirmado por el usuario. Carga aditiva/idempotente por catalog:sync, integrada en preparación F5 después de migración/compilación; preserva opciones existentes y falla ante unidades incompatibles. Solo se ejecutó en clúster de pruebas, no sobre desarrollo.
- Archivos: media de perfil/producto comparte procesamiento seguro. Privacidad por asociación/estado vigente, sustitución transaccional, gracia 24 h al retirar. media:cleanup simula por defecto y --apply retira solo huérfanos caducados en lotes, revalidando asociaciones y rutas UUID; conserva filas y archivos asociados a productos dados de baja. Herramientas y recomendaciones de revisión en README.
- Evidencia propia: 18 casos B4 y regresiones B0 a B3, 75 casos reales (81 reportados por Node con seis contenedores); npm test salida 0. Typecheck/lint y compilación API/web salida 0; HTML inicial sin datos privados y dependencias F5 comprobados. Word/dos migraciones intactos; sin nueva migración/schema, .env modificado, admin real o proveedor externo.
- Queda: revisión visual/teclado/navegadores del usuario sin Cowork; catálogo/detalle B5 y propagación cinco segundos B6; producción con backup/almacenamiento compartido/cuota global/limpieza coordinada, PO/revisión de equipo/DoD. No se marcan completas HU-07/HU-08/HU-09/HU-21 ni backlog del Word por esta entrega. Siguiente B5.

## Resultado de T-011 · B5 implementado · 2026-11-04

- Público: cuatro lecturas reales de productores/perfil/catálogo/detalle con privacidad por estado/actividad/rol, ocultación/baja y media ready; campos explícitos sin correo de acceso/estado privado. No-store, listas estables/paginadas con snapshot, agotados visibles y catálogo vacío distinto de no disponible. Acceso de dueño/admin no amplía estas respuestas ni renueva su sesión.
- UI: /productores, /productores/[id], /productos/[id], enlazados desde inicio/navegación/cuenta. Muestra perfil/contacto público, fotos y productos con DOP/unidad/categoría/stock; enlaces reales entre productor y detalle. Selector local positivo/exacto por escala y stock, sin reserva/pedido/compra. Actualizar conserva texto y exige corregir si supera stock nuevo; carga/error/no disponible diferenciados y datos previos marcados desactualizados ante fallo.
- Evidencia propia: diez casos B5 HTTP/PostgreSQL/media aislados y caso de selector compartido, con regresiones B0 a B4: 86 casos reales, 93 reportados por Node con siete contenedores; npm test/typecheck/lint salida 0. API y web compiladas correctamente, HTML inicial/navegación comprobados. No nueva migración/schema/instalación de librerías ni cambios a Word, .env, cuentas o datos de desarrollo.
- Límites: B5 actualiza manualmente. B6 añadirá sondeo/reconexión/enfoque y medirá objetivo de cinco segundos; no acreditado aún. Revisión visual/teclado/navegadores del usuario sin Cowork, revisión ajena/PO y DoD pendientes, así como operación de producción. Próximo B6; no se declaran completas historias por 28 endpoints registrados.

## Resultado de T-012 · B6 implementado · 2026-11-04

- Runtime: vistas públicas actualizan cada dos segundos al completar petición, con timeout 2500 ms y sin solapamiento por recurso. Pausan al ocultar/desconectar, revalidan al foco/visibilidad/online o petición manual, invalidan respuestas tardías y cancelan al desmontar. Error/pausa/offline conservan selección/datos marcados inciertos, bloqueando cantidad hasta lectura válida; 404 retira ficha/catálogo. Sondeo no renueva sesión.
- Evidencia: seis casos de planificador con tiempos controlados y siete de DOM Edge sin interfaz con HTTP/PostgreSQL/media reales aislados. Diez cambios AX-02, cada muestra bajo cinco segundos: máximo catálogo 2010 ms y detalle 1893 ms. [Tabla](evidence/b6-realtime.md) y [JSON](evidence/b6-realtime.json) incluyen entorno/reloj/condiciones/límites.
- Checks: npm test aprobó 92 casos de contratos/API/base/planificador; siete de navegador adicionales dan 99 casos distintos (107 reportados contando ocho contenedores, sin contar repeticiones del planificador). test:realtime, tipos, lint y compilación API/web correctos. Dependencia Playwright solo de desarrollo, audit de producción sin avisos. Word/dos migraciones/.env/desarrollo conservados, sin endpoints/schema nuevos.
- Límites: local Windows, Edge 156.0.4314.58, 1280×900, un productor/producto; API redirigida al puerto real efímero mediante transporte de prueba sin alterar respuestas. Visibilidad simulada no demuestra throttling real. Sin Cowork/capturas/revisión visual; compatibilidad ampliada, revisión del usuario/PO/equipo y producción/DoD pendientes. Siguiente B7, integración/UX/compatibilidad.

- Publicación principal posterior (2026-11-05, solicitada por el usuario): https://agroconecta-2026.web.app ya sirve Valle al amanecer y el código 6800fbe mediante la imagen del preview; Cloud Run agroconecta-00005-nwc al 100 %, WEB_ORIGIN principal verificado. HTTP portada/ambos WebP 200; evidence/t024-fondo.md. Las referencias anteriores a live conservado corresponden al estado previo a esta promoción.

- Próxima mejora operativa: T-026 especifica entrega por doble clic; T-027 pendiente de implementar tres lanzadores (GitHub, principal, accesos), según specs/actualizacion-doble-clic.md. No requiere iniciar base/servidores ni compilar manualmente; esta fase solo documenta.

- T-027 completada (2026-11-05): lanzadores de GitHub, principal y accesos disponibles en raíz; guía docs/actualizar-con-doble-clic.md. Verificación aislada Windows PS 5.1 aprobada (44 checks); sin nueva publicación/login real. evidence/t027-delivery.md. Esta entrada sustituye el estado pendiente anterior de T-027.
