# Decisiones

## D-001 · 2026-11-04 · Conservar el backlog y las actas en su fuente

- Contexto: el único archivo inicial es el Word v2.0; ya contiene Product Backlog, Sprint Backlog y dos actas. No existe seguimiento `.cru/` ni archivos de tareas o bitácora separados que adoptar mediante rutas.
- Elegida: conservar el DOCX intacto como fuente de requisitos, backlog e historia del equipo. Registrar en `.cru/` el estado comprobado, tareas de preparación y continuidad de sesiones nuevas, con referencias a las secciones originales.
- Consecuencias: no se migran ni duplican las 38 entradas del backlog ni las actas. Las tareas T-xxx no representan historias ya implementadas. Las HU mantienen sus IDs y responsables documentales.

## D-002 · 2026-11-04 · Limitar esta sesión a organización documental

- Contexto: el usuario pidió iniciar Real Use, leer la documentación y organizar `.cru/`, sin implementar código.
- Elegida: crear únicamente los cuatro archivos base de seguimiento. No elegir stack ni generar estructura de aplicación. Usar la plataforma web como hecho de la documentación; no inferir Android por la ubicación del proyecto.
- Consecuencias: la especificación del Sprint 1 es el siguiente hito propuesto. Las decisiones abiertas requieren evidencia o respuesta; una planificación documental no habilita implementación. No se crean AGENTS.md ni instrucciones globales; se puede proponer posteriormente un enlace breve a PROJECT.md si resulta útil.

## D-003 · 2026-11-04 · Web responsive y Sprint 1 completo

- Contexto: consulta de T-002 sobre restricciones y alcance de este chat.
- Elegida por el usuario: «Mantener web responsive; stack sin imposiciones» y «Sprint 1 completo: HU-01 a HU-09 y administración».
- Consecuencias: preparar para todo el equipo autenticación, exploración, catálogo, gestión del productor y administración inicial; conservar responsables originales. No se requiere una app nativa. AgroConecta sigue como nombre de trabajo, sin decidir marca pública. Continúa la prohibición expresa de implementar código.

## D-004 · 2026-11-04 · Entregar HU-21 por partes con dependencias explícitas

- Contexto: HU-21 incluye criterios de pedidos y reseñas, cuyos módulos se planifican en sprints posteriores.
- Elegida por el usuario: respondió «Recomendado» a la pregunta que proponía aprobar/rechazar/suspender productores, listar usuarios y ocultar productos, aplazando pedidos y reseñas.
- Consecuencias: ese es el alcance administrativo del Sprint 1; consulta de pedidos se recupera en Sprint 2 y moderación de reseñas en Sprint 3. HU-21 permanece parcialmente cubierta hasta verificar todos sus criterios y la DoD. El Word no se modifica y las asignaciones no cambian. Pendiente validación formal del PO; no se inventa su identidad.

## Recomendación R-001 · 2026-11-04 · Stack propuesto, sin aceptación expresa

- Propuesta del agente: Next.js (React) con TypeScript, API REST en NestJS/Node.js, PostgreSQL y Prisma. Frontend, API y datos separados, con reglas de negocio en la API. Motivos, alternativas, límites y documentación oficial en PROJECT.md.
- Fundamento: catálogo público y SEO futuro, paneles interactivos, permisos por rol, módulos repartidos entre integrantes y transacciones para inventario/pedidos posteriores.
- Estado: recomendación solicitada, no decisión tecnológica aceptada por el usuario. Su respuesta «stack sin imposiciones» no elige esta combinación. La experiencia del equipo no está confirmada; versiones, servicios de correo/imágenes y alojamiento quedan pendientes. No se instalan paquetes ni se inicia proyecto.

## Propuesta R-002 · 2026-11-04 · Diseño documental del Sprint 1

- Contexto: el usuario pidió continuar con T-003; al releer la carpeta se encontró una base Next.js/NestJS/PostgreSQL/Prisma nueva respecto al inventario de T-002. Se conserva sin modificarla; su presencia no prueba aceptación anterior en este chat ni historias funcionales realizadas.
- Propuesta: especificación en `.cru/specs/sprint-1.md`, con roles, estados, propiedad, sesiones, recuperación, productos, datos y contratos futuros. Solo `/`, `GET /health` y `DevelopmentMarker` se consideran existentes. Los detalles técnicos y parámetros del borrador se identifican como propuestas.
- Consultado, aún sin acuerdo: P-01, preparar productos privados antes de aprobación; P-02, actualización automática del catálogo en hasta cinco segundos frente a recarga explícita; P-03, DOP y precisión del inventario. No se aplica una opción por silencio.
- Consecuencias: T-003 permanece en curso; T-004 no se inicia. No se implementa código, no se cambia el esquema, no se aplican migraciones ni se instala o inicia ningún servicio.

## D-005 · 2026-11-04 · Preparación privada antes de aprobación

- Contexto: P-01 de T-003; el Word exige aprobación para visibilidad pública, pero no delimita la preparación previa.
- Elegida por el usuario: «Preparar perfil y productos privados; publicar al aprobarse (recomendado)».
- Consecuencias: productor pendiente puede gestionar perfil y productos privados; al aprobarse, los productos preparados válidos se hacen públicos sin una segunda aprobación por producto, respetando bajas lógicas y ocultaciones. No se declara una preparación privada como publicación pública realizada.

## D-006 · 2026-11-04 · Actualización automática del inventario

- Contexto: P-02 de T-003; precisar «tiempo real» de HU-05.
- Elegida por el usuario: «Actualización automática de catálogos abiertos, objetivo máximo 5 segundos (recomendado)».
- Consecuencias: actualizar catálogo/detalle abiertos sin recarga manual; objetivo medido desde la escritura confirmada hasta su reflejo visible. La especificación propone condiciones de medición y comportamiento al desconectarse. T-004 detallará comprobaciones; ninguna medición se ha ejecutado.

## D-007 · 2026-11-04 · DOP y cantidades según unidad de venta

- Contexto: P-03 de T-003; moneda y precisión no estaban definidas.
- Elegida por el usuario: «DOP; cantidades decimales por peso y enteras por unidad (recomendado)».
- Consecuencias: moneda única DOP; fracciones para unidades por peso, enteros para docena, saco u otras unidades de venta. Sin conversiones monetarias o entre unidades. Una escala máxima de tres decimales para peso sigue siendo propuesta técnica, no decisión numérica aceptada explícitamente.

Actualización de R-002: consultas resueltas mediante D-005 a D-007; T-003 completada documentalmente. Los restantes parámetros y contratos propuestos conservan ese carácter. T-004 queda pendiente; no se implementa código.

## Propuesta R-003 · 2026-11-04 · Matriz y secuencia de trabajo de T-004

- Contexto: el usuario pidió el siguiente paso, correspondiente a T-004. La restricción de no implementar permanece vigente.
- Preparado: secciones 12 a 16 de specs/sprint-1.md; localizadores HU-xx.Cnn por orden del Word, evidencia esperada por criterio, diez comprobaciones transversales, RNF y DoD íntegros, registro de resultados, comandos reales y bloques B0 a B8 por dependencia.
- Estado: plan documental completado, sin pruebas funcionales ejecutadas ni validación formal de producto. Los bloques son propuestas para revisión, no nuevas tareas de implementación o nuevas asignaciones. No se modifica el Word ni se duplica su backlog.
- Consecuencias: T-004 completa y preparación documental terminada. Primer bloque futuro propuesto B0 (datos/contratos); no se inicia por cerrar este plan. Mientras se conserve la instrucción de no implementar, la continuación puede concretar B0 documentalmente. Los criterios de pedidos/reseñas de HU-21 siguen abiertos en sus sprints de recuperación.

## D-008 · 2026-11-04 · Diseño técnico de B0, sin implementación

- Contexto: el usuario pidió el siguiente paso tras T-004; se concretó B0 documentalmente como T-005, manteniendo la instrucción previa de no implementar. Es una tarea adicional autorizada de diseño, sin duplicar el backlog.
- Elección técnica del agente: base de diseño B0-D01 a B0-D07 en specs/b0-datos-contratos.md; tipos/campos/DTO exactos, visibilidad derivada, decimales con validación anterior a persistencia, ownership y transacciones, media controlada, contratos de actividad y errores. Detalles rutinarios elegidos dentro del encargo de diseño, no aceptaciones expresas atribuidas al usuario.
- Refinamientos: sin lifecycle/publicación duplicada, precio DOP a dos decimales y peso hasta tres como límite técnico, GET de media con autorización y POST de actividad para separar interacción de polling. Catálogos comerciales, proveedores y propuestas de producto aún abiertas se señalan aparte; no se inventan datos aprobados.
- Consecuencias: T-005 completa documentalmente. Nada del esquema, migraciones, rutas o pruebas de B0 fue implementado/ejecutado. B0 funcional requiere petición posterior que autorice código; B1 depende de B0 implementado, no solo especificado. No se abre otra ronda de documentación automáticamente.

## D-009 · 2026-11-04 · Implementación B0 autorizada y verificada

- Autorización: el usuario pidió «Implementa B0 según la especificación», levantando la restricción previa de código para ese bloque. T-006 depende de T-005; no habilita B1 a B8 por defecto.
- Implementado: migración aditiva y schema del dominio con CHECK/FK/índices, paquete workspace de contratos Zod/tipos/vistas/políticas, catálogo de operaciones futuras y soporte de JSON/validación/errores HTTP. No se crean controladores de negocio ficticios ni se afirma que las políticas puras sustituyen permisos transaccionales de servicios posteriores.
- Verificación: node:test para contratos, HTTP (health simulado) y PostgreSQL real aislado; historial vacío/upgrade con marcador, restricciones y rollback, token condicional desde dos conexiones y cliente generado. Prisma validate/generate, typecheck/lint/build correctos.
- Datos: ninguna migración aplicada al desarrollo existente; pruebas en clúster temporal de puerto/credencial aleatorios con limpieza limitada a su directorio verificado. Sin seed comercial o cuenta admin real. Conservados Word y migración inicial.
- Continuidad: B1 (identidad y sesiones) es el siguiente bloque propuesto, aún sin iniciar. Correo, proveedores, UI funcional, SLA de actualización y DoD de historias siguen pendientes de sus entregas.

## D-010 · 2026-11-04 · B1 implementado bajo la continuación solicitada

- Autorización: «Continua con lo siguiente» tras proponer explícitamente B1. T-007 implementa HU-01/HU-02 a nivel de código/UI/API y aprovisionamiento interno, sin adelantar B2 a B8 ni afirmar DoD del equipo completa.
- Elección técnica: Argon2id con trabajo acotado, sesión opaca persistida/hash, HMAC CSRF ligado a sesión, cookie HttpOnly/SameSite/Path/Secure según HTTPS, parámetros de la especificación, bloqueo durable de cuenta y límites por IP en memoria. No confiar en X-Forwarded-For sin proxy explícito. Metadatos de expiración en respuesta permiten a UI caducar sin renovar por polling.
- Verificación: doce casos B1 con PostgreSQL real y HTTP/CLI, más regresiones de B0; types/lint/build correctos. No se crea admin de desarrollo ni se migra la base local; fixtures/cuentas de ensayos aislados.
- Límites: rate limiter de fuente es por instancia; revisar despliegue/proxies y secreto compartido antes de producción. Correo y recuperación pendientes de B2, UI comercial de B3 en adelante; no convertir guardas genéricos en evidencia de endpoints aún inexistentes.

## D-011 · 2026-11-04 · Revisión visual del usuario, sin Cowork

- Instrucción: «las revisiones en cowork dejalas ya que sere yo el que revise, pero si puedes hacer revisiones sin cowork estaria perfecto».
- Elegida: detener revisiones visuales con Cowork y reservarlas al usuario; continuar revisión de código, pruebas automatizadas, HTTP/base aislada, tipos, lint y compilación. Se guarda como preferencia del proyecto para próximas tareas, no instrucción global.
- Consecuencias: T-007 se cierra por implementación y verificaciones automáticas; la revisión visual completa queda pendiente del usuario y no se presenta como aprobada. La observación parcial previa de registro/acceso/productor a 360 px no acredita toda la UI o compatibilidad. Sin nuevas acciones de Cowork tras el cierre de esa revisión.

## D-012 · 2026-11-04 · B2 y correo SMTP local

- Autorización: «$real-use siguiente» retoma B2 tras T-007, con preferencia D-011 vigente. Se elige SMTP configurable con Nodemailer y buzón de loopback real en RAM, sin proveedor externo, credenciales nuevas ni envíos a terceros. Decisión técnica de implementación, no aprobación de proveedor o garantía de producción.
- Seguridad: token 256 bits/64 hex minúsculas, SHA-256 en base, 15 minutos, URL en fragmento desde WEB_ORIGIN; consumo único y cambio/revocación atómicos con bloqueo común de User. Endpoints con Origin/JSON y cuotas por operación/IP/correo; respuestas equivalentes y sin espera de SMTP. Fallos operativos sin secretos, nuevo token revocado si SMTP falla.
- Operación: cola secuencial de máximo 100 solicitudes en memoria, sin reintentos ni garantía durable. Cierre ordenado drena antes de desconexión Prisma; límites y cola por instancia. Producción/proveedor/operación durable pendientes explícitos. README permite probar con npm run mail:inbox; .env existente intacto.
- Evidencia: once casos B2 con HTTP/SMTP/PostgreSQL real aislado y regresiones, tipos/lint/build correctos. La recepción local acredita el buzón de pruebas; no acredita producción, revisión visual, aceptación del PO ni DoD completa. Siguiente bloque recomendado B3; no se implementa al cerrar T-008.

## D-013 · 2026-11-04 · B3: perfil/foto y moderación inicial

- Autorización: `$real-use siguiente` tras T-008 autoriza el siguiente bloque B3, registrado como T-009. Se mantiene D-011 sin Cowork; pruebas propias y revisión de código, revisión visual del usuario pendiente. Responsables documentales del Word conservados, sin atribuir aceptación PO.
- Alcance: perfil propio (texto, contacto público, foto), listados/revisión de usuarios/productores y transiciones pending→approved/rejected y approved→suspended. Rechazo/suspensión requieren motivo; edición permitida en pending/approved, lectura privada en rejected/suspended. No se habilita reactivación por el helper de diseño de B0 que admite esa propuesta; runtime aplica solo transiciones del alcance inicial.
- Integridad: versión compartida de perfil y moderación, bloqueo User y revalidación transaccional de actor/sesión/rol/estado, cambio/evento atómicos. Lecturas paginadas con snapshot y campos explícitos; ni cliente ni productor reciben capacidades admin por manipular URL/cuerpo.
- Fotos necesarias para HU-08.C03: almacenamiento privado local elegido técnicamente, sin cuentas externas; sharp decodifica raster permitido, retira metadatos y genera WebP completo/miniatura. Asociación own/ready/profile/fecha/exclusiva en transacción; entrega no-store con privacidad vigente. Endpoint de carga implementa solo purpose=profile; product y operación completa de archivos se mantienen en B4. Producción exige MEDIA_DIRECTORY absoluto explícito fuera de public/. No se inventa proveedor compartido ni garantías de backup/cuota global.
- Evidencia: catorce casos B3 y regresiones con PostgreSQL/HTTP/archivos reales aislados, tipos/lint/build correctos. Catálogo/propagación pública se verificará en B5/B6 y revisión visual por el usuario; no se marca completa HU-08/HU-21 ni DoD por este bloque. Próximo B4, sin iniciarlo automáticamente.

## D-014 · 2026-11-04 · Catálogo inicial acordado para B4

- Pregunta pendiente real de producto: categorías/unidades no estaban definidas; se preguntó con opciones mientras avanzaba la implementación independiente. Respuesta explícita: «Usar el catálogo recomendado».
- Acordado: Frutas, Vegetales, Granos y Tubérculos; unidades Libra, Quintal, Docena y Saco, sin conversiones. Libra/Quintal por peso y Docena/Saco enteros conservan D-007; tres decimales por peso sigue detalle técnico de B0.
- Implementación: códigos frutas/vegetales/granos/tuberculos y libra/quintal/docena/saco, etiquetas de presentación separadas. CLI catalog:sync aditiva/idempotente, conserva etiquetas/actividad existentes, falla ante unidad con kind/escala incompatibles, sin crear productos/usuarios. F5 prepara opciones después de compilar/migrar, solo cuando el operador lo inicia. Ensayos en base temporal; no cargado en desarrollo por el agente.

## D-015 · 2026-11-04 · B4 implementado y operación de media

- Autorización: `$real-use siguiente` después de T-009, bloque B4 seleccionado como T-010. Catálogo confirmado por respuesta expresa en D-014; no se amplía a catálogo/detalle público B5, actualización B6 o compras.
- Datos: precio DOP y stock como texto decimal, sin Number/redondeo. Se conserva precisión original de stock en DTO hasta validar unidad (rechazar 1.000 en enteros); la vista normaliza. Edición conserva unidad/currency/dueño, versiones y lock User evitan cambios perdidos y escrituras después de suspensión. Baja lógica repetida propia es 204, conserva referencias y bloquea edición.
- Moderación: ocultar con motivo/confirmación y evento atómico, sin levantar ocultación desde edición propia ni repetir eventos; reversión de ocultación sigue propuesta sin habilitar. Listas por propiedad y filtros administrativos estrictos con snapshot.
- Media: propósito product reutiliza validación/procesamiento privado B3; asociación own/ready/propósito/fecha/exclusividad y orden en transacción de producto. Desasociar imagen/foto inicia gracia de 24 h; CLI de limpieza seca por defecto y --apply en lotes de 100, revalida bajo lock User, bloquea asociación marcando failed, elimina solo sus dos archivos UUID dentro de raíz privada y conserva fila. Asociaciones, incluidas bajas, impiden limpieza. Sin temporizador, sin tocar archivos locales anteriores del usuario.
- Operación: catálogo inicial aditivo por CLI/F5; pruebas con conexión/archivos temporales y credenciales no impresas. Disco local, cuotas por instancia y limpieza manual no acreditan backup/almacenamiento compartido/cuota global/producción. Revisión visual propia del usuario, sin Cowork; PO/DoD e integración pública/SLA pendientes. Siguiente bloque B5.

## D-016 · 2026-11-04 · B5 público y selector local

- Autorización: `$real-use siguiente` tras T-010, siguiente bloque B5 seleccionado como T-011. Sin decisiones nuevas de producto necesarias; se conservan alcance, catálogo D-014 y preferencia D-011 sin Cowork.
- API: cuatro lecturas públicas restantes de B0, con filtros en servidor/listas/detalle/conteos, no-store y serializadores explícitos. Solo productores aprobados/activos con rol producer y productos no ocultos/de baja con imágenes ready de producto. Catálogo vacío 200, no público/inexistente 404; autenticación no amplía vista pública. Snapshot de parent/list/count, orden estable y paginación estricta. Consultas públicas no renuevan sesión; media aplica rol/estado coherentes.
- Interfaz: /productores, /productores/[id], /productos/[id], navegación e inicio reales. Selector local positivo, escala y stock exactos mediante BigInt escalado, sin reserva/compra/pedido o conversión. Cantidad escrita se conserva al reconsultar; error impide validarla como actual y 404 confirmado retira la ficha.
- Límite de bloque: actualización manual B5. Sondeo, reconexión/enfoque y medición del objetivo de cinco segundos son B6; no se atribuye su cumplimiento a estas lecturas. Revisión visual/teclado/compatibilidad del usuario y DoD del equipo pendientes. 28 endpoints no equivalen a producto/sprint completado.
- Evidencia propia: diez casos HTTP/PostgreSQL/media B5 y un caso de selector en contratos, regresiones previas y tipos/lint/compilación correctos. No cambio schema/migración, Word, .env o datos de desarrollo, proveedor o despliegue. Siguiente bloque B6.

## D-017 · 2026-11-04 · B6 automático y medición local

- Autorización: `$real-use siguiente` tras T-011, bloque B6 como T-012. Se conserva D-011: sin Cowork, capturas o revisión visual del agente; automatización DOM en navegador sin interfaz dentro de pruebas autorizadas. No se usó el navegador/perfil/pestañas del usuario ni se delegó trabajo.
- Mecanismo: planificador público común, intervalo 2000 ms desde finalización, timeout 2500 ms, una solicitud activa por recurso. AbortController/generación descartan respuestas antiguas, una intención de revalidación agrupada espera el aborto; foco/online/visibilidad exigen lectura nueva. Oculto/offline pausa; error mantiene dato marcado desactualizado y 404 retira recurso; cantidad local se conserva y no se valida contra dato incierto. No-store/credentials=omit, sin llamar actividad de sesión.
- Ensayo: Playwright como dependencia de desarrollo, Edge instalado sin interfaz y Next compilado sobre API/PostgreSQL/media aislados. Diez escrituras reales desde productor HTTP y cliente leyendo catálogo/detalle DOM; instrumentación de prueba registra t0 al retornar transacción confirmada y t1 al observar texto/atributo DOM con reloj Date.now común. route.fetch redirige origen API del build al puerto efímero sin fabricar respuestas. Bracket de reloj 3 ms.
- Resultado local: todas las diez muestras <=5000 ms; máximo catálogo 2010 ms y detalle 1893 ms, con stock cero y selección conservada. Tabla/JSON en evidence/b6-realtime. También pasan reconexión, pausa/foco simulados, timeout/fallo, ocultación/suspensión/media y no renovación de sesión por sondeo.
- Límites: un productor/producto, red local y Edge 156.0.4314.58 a 1280×900. Visibilidad simulada por propiedad/evento del DOM; no acredita throttling de SO, móvil, compatibilidad general o producción. Revisiones de usuario/PO/equipo pendientes. No se infiere SLA garantizado de configurar dos segundos. Siguiente B7, sin iniciarlo al cerrar T-012.

## D-018 · 2026-11-04 · Hosting y migración a Firestore solicitados

- Nueva prioridad del usuario: implementar hosting GitHub/Firebase por experiencia previa, antes de continuar B7 de forma automática. Respuestas expresas: «Aceptar Blaze y posibles cargos, con presupuesto por definir», «Migrar a Firestore para usar Firebase como base» y «Crear proyecto y repositorio nuevos para AgroConecta (recomendado)».
- GitHub Pages no se elige como runtime del marketplace: es estático y tiene restricciones de uso comercial. GitHub se usa para repositorio/CI; propuesta elegida de implementación: Firebase Hosting delante de Cloud Run (Next/Nest en un origen), Firestore y almacenamiento privado Firebase/Cloud Storage. Firestore reemplaza persistencia SQL; no basta cambiar DATABASE_URL.
- Recursos nuevos autorizados y creados: proyecto agroconecta-2026 y repositorio privado https://github.com/Cukiti/AgroConecta. No se reutiliza el proyecto Firebase de otra aplicación detectado inicialmente. Creación no equivale a despliegue activo ni habilitación de servicios pagados; presupuesto/destino de facturación por concretar antes del despliegue facturable.
- Se conservan garantías/contratos B0 a B6 y código PostgreSQL como referencia de regresión durante la transición; pruebas nuevas usarán emuladores demo, sin copiar datos locales automáticamente. No se migra a Firebase Authentication por inferirlo del uso de Firestore; identidad/sesiones actuales deben conservar su contrato o cambiarse de forma explícita y verificada.

## D-019 · 2026-11-04 · Destino de facturación y controles iniciales

- Respuesta expresa: «Pago de Firebase · 814BC4; alerta USD 10/mes (recomendado)».
- Proyecto agroconecta-2026 vinculado a esa cuenta; alerta mensual exclusiva creada con umbrales 50/90/100 %. Es aviso, no un límite de gasto.
- Región us-east1 como decisión técnica; base Firestore nativa con protección de borrado, bucket Cloud Storage privado por IAM y runtime dedicado. No se usan proyectos de otras aplicaciones.
- Código/CI en GitHub privado; Hosting Firebase reenvía a Next/Nest en Cloud Run. Se conserva la identidad propia, sesiones/Argon2id y contratos. Cookie __session por el requisito de reenvío de Hosting.
- Se mantiene el entorno SQL local de referencia. Sin migración automática de datos privados, sin Firebase Authentication inferido, sin SMTP productivo ni administrador predefinido.

## D-020 · 2026-11-04 · Identidad administrativa y proveedor SMTP

- Respuestas del usuario en T-014: administrador «Cukiti», correo developercukiti@gmail.com; proveedor existente confirmado como Brevo. No se infiere dominio ni remitente verificado a partir del correo administrativo.
- Usuario pidió abrir páginas del navegador para iniciar sesión y localizar la configuración. Se abrieron Secret Manager del proyecto propio y login.brevo.com en el navegador integrado. El usuario introduce sus credenciales en el proveedor, no en el chat.
- Preparación administrativa: contraseña inicial aleatoria fuerte generada sin impresión y payload de alta protegido en Secret Manager; ejecución interna con la imagen ya validada, sin alta pública ni promoción de correos existentes. Mantener evidencia de resultado antes de marcar la cuenta creada y limitar el acceso temporal del runtime al secreto de bootstrap.
- Aprobación posterior explícita: generar/configurar clave dedicada AgroConecta-produccion-20261104, estándar con vencimiento de un año y remitente developercukiti@gmail.com. Configuración real en revisión agroconecta-00002-vsb. La clave anterior quedó intacta; no se renombró el remitente preexistente. Usuario estableció su contraseña por correo y accedió como Administrador; versión bootstrap deshabilitada y permiso temporal retirado.

## D-021 · 2026-11-04 · B7 automatizado aislado y límites de compatibilidad

- `$real-use siguiente` después de T-014 selecciona B7 como T-015, sin adelantar B8 ni publicar al cerrar. Se conservan cambios locales T-014 y la configuración SMTP/Firestore desplegada. No se usaron credenciales/sesiones reales ni el navegador del usuario para estas pruebas.
- Suite sobre Next/Nest combinado con API relativa, Firestore demo y SMTP loopback RAM; Playwright sin interfaz, sin interceptar respuestas. Edge/Chrome instalados, Firefox/WebKit builds de Playwright, 360/768/1280 × 900 CSS px. No se equiparan a Safari real, dispositivos físicos o las dos últimas versiones estables exigidas por RNF-04.
- Axe como dependencia de desarrollo, verificación complementaria WCAG 2 A/AA y 2.1 A/AA. Cero infracciones detectadas no significa conformidad; ocho incompletos de contraste pendientes. D-011 sigue vigente, revisión visual del usuario sin Cowork.
- Correcciones: categoría controlada para conservar su valor durante sustitución asíncrona de opciones y recarga; destino de salto principal enfocable y enlace con tabindex cero explícito. Ambas verificadas en recorridos reales, sin relajar el criterio de foco al fallar WebKit.
- Se conserva matriz de 69 criterios y cobertura AX/RNF separando evidencia histórica, nueva y faltantes. B7 automatizado completo no acredita historias/DoD, aceptación PO, 4G, SLA ni disponibilidad mensual. CI Linux ampliada pero no ejecutada remotamente en esta tarea.

## D-022 · 2026-11-04 · Entrega B8 en PR y canal de revisión, sin aceptación inferida

- `$real-use siguiente` después de B7 autoriza preparar B8/T-016 y su entrega de pruebas. Rama feature/entrega-sprint-1, develop desde main existente y PR #1 borrador. No se fusiona ni se promueve a producción por cerrar seguimiento.
- Usuario indicó que los roles están en el documento. Releída la sección 2 del Word y anexo A: JS/Joenny Soriano figura como Scrum Master y responsable de GitHub/despliegue; PO está «Por confirmar» y no se identifica un revisor ajeno concreto. Se mantienen esas asignaciones; el agente no se adjudica validación del PO ni revisión independiente.
- Preview b8-review separado de la web habitual. Primer intento de pinTag sobre el mismo servicio fue rechazado por Firebase al estar live sin fijar; tráfico vivo conservado y etiqueta de ensayo retirada. Solución: servicio agroconecta-b8-review independiente, mismo digest, secretos referenciados y datos compartidos. Ambos servicios mínimo 0/máximo 1: puede haber dos instancias y costes adicionales; la alerta USD 10 no es un cap.
- Canal válido siete días; su caducidad no elimina el servicio Cloud Run. Sin automatización de borrado o nuevas cuotas/planes contratados. No se cambió el administrador o su contraseña, las reglas de datos o el proyecto de otra aplicación.
- Investigación de pagos añadida como notas del agente para revisión de DS en Sprint 2; fuentes oficiales, sin seleccionar proveedor, cotizar cargos, crear cuentas ni implementar cobros.

## D-023 · 2026-11-05 · Dirección pixel art con Aseprite, especificación primero

- Petición explícita `real-use spec`: árbol animado que crece y se expande por la esquina del inicio, ideas de animación e iconos para todos los botones para elevar la presentación visual. Aseprite es el medio solicitado; se descubrieron sus herramientas disponibles sin ejecutarlas.
- T-017 registra storyboard, 28 familias y cobertura por rutas/controles reales. «Jardín editorial», paleta, árbol genérico/frutos, esquina superior izquierda y tiempos son recomendaciones del agente pendientes de revisión visual, no decisiones aprobadas por el usuario.
- Iconos acompañan texto y estado real, con fallback estático y movimiento reducido. Reordenar «Subir imagen» se distingue de subir archivos. No se agregan funciones comerciales nuevas ni se considera cerrada la DoD por mejorar la imagen.
- T-018 muestra Aseprite, T-019 kit completo y T-020 integración se planifican en secuencia. No se implementa por la operación spec; se conserva T-016 y la preferencia de revisión visual por el usuario sin Cowork.

## D-024 · 2026-11-05 · Árbol completo desde el primer fotograma

- Tras la muestra, el usuario aportó dos referencias y pidió una mejora significativa con tronco/raíces ya formados para evitar su crecimiento. Se descarta el storyboard semilla/brote/tronco; no se toma su comentario como aprobación del kit anterior.
- T-021 redibuja el árbol en Aseprite: copa continua irregular y texturizada, ramificación y corteza con volumen, raíces maduras y fijas. Solo brisa de follaje, con reposo estático y sin grow. V1 conservada en archivo local y V2 activa en mesa/exportaciones.
- Otros iconos pendientes de adaptar a la dirección que el usuario valide; sin integración web o despliegues al revisar el árbol.

## D-025 · 2026-11-05 · Dirección del árbol aceptada; continuar el kit

- Tras V3, el usuario responde «Ok me gusta continua». Se registra aceptación estética comunicada del árbol V3 y autorización para T-019, sin inferir aceptación de iconos aún no producidos o DoD de B8.
- Se conserva el árbol formado y la brisa de follaje; el kit se desarrolla en una carpeta nueva con variantes para fondos claros/verdes. T-020 integración continúa separada de esta entrega de recursos.

## D-026 · 2026-11-05 · Integración pixel art con estados reales y fallback

- `$real-use siguiente` continúa T-020 después de entregar el kit. Se integran recursos sin ampliar funciones comerciales o publicar automáticamente. Árbol SSR completo, reserva de espacio y brisa; emblema y controles con texto accesible preservado.
- PNG estático primero, atlas diferido con éxito de carga; movimiento reducido evita atlas/animación, visibilidad pausa movimiento. Guardar/subir separados, éxito/error solo desde operaciones reales; selección administrativa y confirmación tienen semánticas distintas.
- Incidencia reproducida WebKit en precarga RSC: PixelLink usa prefetch=false por defecto según la documentación Next local; la repetición completa pasó sin excluir errores. No se habilitan rutas anticipadas o se cambia autenticación por mejorar iconos.
- T-020 termina en alcance técnico local; revisión visual del usuario y pendientes humanos de T-016 siguen explícitos. No publicación o aceptación de DoD inferida.

## D-027 · 2026-11-05 · Creación interactiva de administradores descartada

- Tras preguntar por una alternativa sin comandos, el usuario indica «olvidalo mejor continuemos» y pide siguiente. Solo se habían leído archivos; no existía implementación o tarea nueva que conservar como funcionalidad activa. No se crea/promociona una cuenta ni se envían invitaciones.
- Se retoma T-016, sin convertir la propuesta en backlog autorizado. La creación interna existente y las credenciales/permisos vigentes se conservan.

## D-028 · 2026-11-05 · Fondos como propuesta, bug administrativo autorizado

- Petición Real Use spec pide opciones/imagenes de fondo y expresamente corregir el fallo de Revisar y bugs encontrados. Se especifican fondos (T-022) y se implementa la corrección comprobable de navegación (T-023), sin extender a otras funciones o reabrir creación administrativa cancelada.
- Tres conceptos generados con image_gen integrado y prompts conservados; A jardín en márgenes es recomendación del agente, no elección del usuario. No se activa un fondo sin selección/instrucción de integración. T-024 queda como trabajo futuro dependiente de elección.
- Respuesta posterior del usuario: «A · Jardín en los márgenes (recomendado)». Dirección A elegida; la pregunta especificó que solo se elegía propuesta. T-024 queda pendiente de integración/optimización posterior, no de volver a preguntar el estilo.
- La navegación entre secciones se alinea con las URLs y la revisión puede reabrirse tras filtro o cambio de sección; historial/teclado incluidos en regresión. La actualización del preview entrega ese arreglo dentro de T-016; no promueve live o cierra DoD.

## D-029 · 2026-11-05 · Prototipo de presentación, funcionalidad básica

- Usuario recuerda expresamente que solo debe funcionar lo básico: se presenta una idea para desarrollar después, y confirma que la dirección actual va bien. Se conserva lo construido; no se interpreta como solicitud de rehacer, borrar o debilitar la aplicación.
- Prioridad vigente: presentación, recorridos básicos estables, navegación clara y corrección de errores que afecten la demo. Soluciones y comprobaciones proporcionales; módulos avanzados y garantías de producción quedan para futuras solicitudes, no se convierten en compromisos actuales.
- Mantener protecciones de cuentas/datos reales y distinguir simulación de funcionalidad implementada. Word/backlog/DoD/evidencias conservados sin aceptación ficticia; pendientes de producción no frenan por sí solos las mejoras autorizadas del prototipo.
- T-025 registra el recordatorio, specs/alcance-prototipo.md lo concreta. Próximo T-024 fondo A sin cambiar stack/hosting o abrir una nueva entrevista de alcance.

## D-030 · 2026-11-05 · B Valle al amanecer sustituye A

- Usuario solicita siguiente y expresa que prefiere B. Se registra el cambio sin volver a preguntar; la selección anterior A permanece en D-028 como historia.
- T-024 integra B solo en portada, con WebP por viewport, panel opaco y paisaje estático. Se conserva el árbol V3 y la funcionalidad básica acordada en D-029.
- Verificación técnica local aprobada; no se presupone aceptación estética. Posteriormente, por petición del usuario, se desplegó el preview sin alterar live (evidencia T-024).

## D-031 · 2026-11-05 · Entrega del prototipo con doble clic

- Usuario solicita Real Use spec para ejecutables que guarden/commit/push a GitHub y publiquen la web principal sin solicitarlo por chat. Se especifican lanzadores .cmd con lógica PowerShell, más preparación de accesos inicial.
- Operaciones separadas y nombres explícitos: GitHub guarda el código; principal publica el SHA remoto concreto con CI aprobada. No hace falta arrancar servicios/base local ni compilar manualmente. Doble clic inicia la operación rotulada sin confirmaciones rutinarias adicionales.
- Reutilizar infraestructura y credenciales existentes; no publicar reglas/índices/secretos por actualizar UI. No force push o resolución automática de conflictos. T-027 implementará; esta operación spec no crea ejecutables ni publica.

- Implementación T-027: .cmd con Windows PowerShell 5.1 y bypass limitado al proceso. Se comparte el flujo con scripts/deploy.ps1; actualización normal de Hosting no aplica reglas/índices. Registro de pasos sin transcript de credenciales y bloqueo por archivo compartido entre lanzadores. Verificación aislada aprobada; no publicación real por cerrar esta tarea.

## D-032 · 2026-11-05 · Primera entrega de compras de demostración

El usuario confirma pago simulado y retiro acordado con el productor. El pedido y el stock se guardan en el entorno de demo. El pago se identifica como simulado. La especificación propone carrito agrupado y confirmación por productor, descuento transaccional al confirmar y reposición al cancelar un pedido pendiente. Los criterios del Word que requieren pago real y reserva temporal siguen pendientes. La etapa comienza en T-029.

## D-033 · 2026-11-09 · T-016 queda en la puerta humana

- El usuario aceptó la portada publicada y el alta de mercancía. Eligió no cerrar la Definition of Done desde el agente.
- T-016 queda bloqueada hasta la revisión de otro integrante, el merge a develop y la aceptación. Las brechas de Safari, dispositivos reales y 4G siguen abiertas.
- `/siguiente` no retoma T-016. T-035 está hecha y revisada en local, sin publicar.

## D-034 · 2026-11-10 · Publicar el alta de mercancía en la demo

- El usuario eligió publicar T-035. No había otra tarea pendiente. T-016 sigue bloqueada por la revisión de otro integrante, el merge a develop y la aceptación.
- Se subió `acb01a8` y la página principal pasó a la revisión `agroconecta-click-acb01a8-9a88abe4` con el 100 % del tráfico. Compras de demostración siguen habilitadas. La Definition of Done no se cierra.

## D-035 · 2026-11-10 · Mercado al por mayor por presentaciones

- El usuario pidió un mercado profesional: publicar visible, explorar productos, pedir a gran escala y hablar con el cliente. Eligió presentaciones (caja, saco, docena o unidad, con piezas, precio y mínimo), cuadrícula de productos más pantalla de productores, chat de texto solo dentro del pedido, y hacerlo por partes.
- Cada producto nuevo tiene una sola presentación. Caja y saco piden las piezas; la docena muestra 12; la unidad es 1. Libra y Quintal ya guardados siguen hasta que el productor los edite. El pago sigue simulado. El chat no cambia el estado y, al entregar o cancelar, queda de solo lectura.
- «Conexión del entorno» sale de la portada. El plan está en specs/mercado-mayorista.md y en T-036 a T-041.

## D-036 · 2026-11-10 · El prototipo sigue en solitario

- El usuario pidió quitar del proyecto la idea de que se trabaja en grupo y de que otros integrantes participan, para seguir el desarrollo con normalidad.
- Anderson continúa solo. No se espera revisión de otro integrante, confirmación de un Product Owner ni merge a `develop` para implementar, revisar o publicar el prototipo.
- El Word de BackUpFront y sus asignaciones quedan como fuente histórica. No se reescriben la bitácora ni ese documento.
- T-016 deja de estar bloqueada por esa puerta. Las brechas de Safari, dispositivos reales y 4G no frenan el prototipo. La Definition of Done original de equipo no se da por cumplida.
- La siguiente tarea de producto sigue siendo T-039.

## D-037 · 2026-11-10 · Publicar el mercado al por mayor en la demo

- El usuario eligió publicar T-036 a T-041. No había otra tarea pendiente.
- Se subió `94ec7f6` y la página principal pasó a la revisión `agroconecta-click-94ec7f6-77d0871e` con el 100 % del tráfico. Compras de demostración siguen habilitadas. El pago sigue simulado. La Definition of Done no se cierra.

## D-038 · 2026-11-10 · Las pantallas explican el paso y acercan el botón

- El usuario pidió que, al mirar una pantalla, se entienda cómo funciona el mercado y que los botones queden en una zona cómoda.
- Se conserva el valle, los iconos pixel y la paleta. No se cambia la marca. Cada pantalla de trabajo lleva una frase con el paso siguiente. La acción principal queda junto al título. En pantallas estrechas, guardar, confirmar, agregar y el acceso al panel se mantienen visibles al bajar.
- No se publica por este cambio. La demo sigue en `94ec7f6` hasta que se pida.

## D-039 · 2026-11-10 · Publicar las pantallas que explican el paso

- El usuario pidió publicar porque no había más cambios que implementar. T-044 ya tenía su visto bueno.
- Se subió `74dd7fd` y la página principal pasó a `agroconecta-click-74dd7fd-0e8819fe` con el 100 % del tráfico. La portada muestra «Ver el mercado» y conserva «Explorar productores».

## D-040 · 2026-11-11 · Publicar ver contraseña

- El usuario pidió publicar el control para ver la contraseña al crear la cuenta y al iniciar sesión. T-046 ya tenía su visto bueno.
- La primera comprobación falló por un corte de red al instalar el navegador de prueba y, al repetirla, porque el botón no llevaba icono. Se añadió el icono de contraseña y la comprobación `43063163432` salió bien.
- Se subió `bd99496` y la página principal pasó a `agroconecta-click-bd99496-b84c44c6` con el 100 % del tráfico.

## D-042 · 2026-11-11 · El personaje acompaña y no elige

- Las cuatro poses salen de las ilustraciones ya aceptadas. Reposo es la imagen actual sin fondo. La pose elegida se genera de frente: el productor ofrece la canasta y el cliente muestra el mango con el pulgar arriba. Lienzo común 800×1200, pies en la misma línea, WebP de menos de 150 KB. La siguiente sesión genera esas poses.
- Un clic o un toque en el personaje no cambia el rol. Lo eligen las tarjetas. El mouse y el foco del radio solo resaltan. Esto sustituye la parte de D-041 en la que la figura también elegía.
- El rol del componente usa `client` y `producer`, como el radio. La respuesta de login ya trae `data.role`. Si es administrador, nadie pasa a la pose elegida y se entra sin esperar. Si es cliente o productor, se celebra unos 900 ms y se entra con `router.replace`, no con `push`.
- Spec: `specs/escenario-roles.md`.

## D-041 · 2026-11-11 · Personajes a los lados del acceso

- En crear cuenta y en iniciar sesión hay un productor a la izquierda y un cliente a la derecha. Solo en crear cuenta se eligen, tanto en la figura como en la tarjeta que ya existe.
- Al elegirlo se gira y sonríe. Al pasar el mouse por el otro se ve la cosecha o la fruta, sin cambiar el rol hasta el clic. No hay pose de decepción ni sonido.
- En iniciar sesión nadie queda elegido. En el teléfono las figuras van arriba del formulario. Se conservan el árbol, los iconos y los campos. Spec: `specs/personajes-acceso.md`.

## D-043 · 2026-11-11 · El rol se elige en el personaje

- En crear cuenta desaparece «Quiero registrarme como». Primero se ven los dos personajes. Al elegir uno aparece el formulario de ese rol. El mouse hace un zoom corto hacia delante.
- Se puede cambiar de rol pulsando el otro personaje. En iniciar sesión el formulario se ve desde el inicio; el zoom no elige a nadie.
- Spec: `specs/escenario-roles.md`.

## D-044 · 2026-11-28 · Validación local del rediseño premium

- El usuario delegó la revisión visual por bloque en el agente. La aceptación de producto queda a cargo del usuario.
- La revisión se hace con datos ficticios en el navegador integrado visible. Edge aporta capturas comparables y regresiones adicionales.
- El trabajo continúa en la carpeta principal y la rama `main`, con un commit local por bloque verificado. Las operaciones remotas y de limpieza requieren autorización expresa.
