# Bitácora de sesiones

<!-- Entradas nuevas al final. Las actas del equipo existentes se conservan en la sección 10 del Word. -->

## 2026-11-04 · Inicio documental de Real Use

- Petición: leer la documentación, organizar `.cru/`, conservar el seguimiento existente y no implementar código.
- Hecho: inspeccionada la raíz, incluidos archivos ocultos; inicialmente contenía únicamente `Documentación del Proyecto MarketPlace de Productores.docx` (42 050 bytes). No había `.cru/`, `docs/`, README, marcadores de stack ni AGENTS.md aplicables en la cadena de directorios inspeccionada. `git status --short` indicó que la carpeta no era un repositorio Git; no se inicializó uno.
- Lectura: extracción de texto OOXML del documento completo, incluidos sus 935 párrafos y 13 tablas; cero imágenes incrustadas. Se revisaron expresamente HU-11 a HU-13 y las filas del Product Backlog para completar la lectura sin truncamiento de la salida. No se hizo revisión visual de la maquetación del Word ni se modificó el documento.
- Fuente: versión 2.0 de BackUpFront; 22 HU, 10 RNF, 38 entradas de Product Backlog, tres sprints y dos actas históricas. Todos los elementos del Sprint Backlog figuran «Por iniciar». Los dailies realizados y sus resultados se atribuyen al documento, sin validación independiente del agente.
- Resultado: creados `.cru/PROJECT.md`, `.cru/TASKS.md`, `.cru/LOG.md` y `.cru/DECISIONS.md`; conservados el backlog, responsables, estimaciones, actas y confirmaciones pendientes en el Word. T-001 completa; T-002 a T-004 pendientes y ordenadas por dependencia. Ninguna HU del producto se marca completada.
- Comprobaciones: lectura posterior de los cuatro Markdown; IDs únicos y dependencias resolubles; rutas de tareas, bitácora y fuente existentes; huella del Word antes y después sin cambios: SHA-256 `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`. Inventario final limitado al DOCX original y cuatro Markdown dentro de `.cru/`.
- Limitaciones: no hay código ni comandos reales de compilación/pruebas. No se ejecutaron pruebas de producto, revisión de UI, validación del PO, revisión de otro integrante ni despliegue. El documento propone web; stack, fechas, PO y varias reglas siguen pendientes. La sección de prototipos contiene marcadores.
- Queda: T-002, precisar plataforma y alcance para redactar una especificación del Sprint 1; después T-003 y T-004. No empezar implementación sin autorización expresa.
- Decisiones: D-001, conservar fuentes históricas sin duplicar el backlog; D-002, organización documental sin código ni stack elegido.
- Prompt para retomar: "$real-use spec: retoma T-002, lee .cru/PROJECT.md y la última entrada de .cru/LOG.md; prepara la especificación del siguiente hito sin implementar código."

## 2026-11-04 · T-002 en curso y decisiones de alcance consultadas

- Petición: retomar T-002, revisar las fuentes, ayudar a definir plataforma y alcance del Sprint 1, preguntar únicamente decisiones abiertas con opciones y recomendaciones, registrar acuerdos y recomendar stack; sin implementar código.
- Hecho: releídas las instrucciones de Real Use para siguiente y los cuatro archivos `.cru/`; comprobadas nuevamente las rutas de instrucciones aplicables y el inventario. Contrastadas las secciones 1, 2, RNF, HU-01 a HU-03, HU-21, HU-22, Sprint Planning, DoD, prototipos y anexo A del Word. Su SHA-256 coincide con la lectura inicial. T-002 movida a En curso; no se han iniciado T-003 ni T-004.
- Hallazgo: la plataforma web responsive y el bloque HU-01 a HU-09 están documentados. HU-21 exige consultar pedidos y moderar reseñas, aunque pedidos y reseñas se planifican después del Sprint 1. Aplazar esos criterios implicaría cobertura parcial de HU-21, no una historia completa bajo la DoD original.
- Consulta enviada: (1) restricciones externas de plataforma y stack o conocimientos del equipo, (2) alcance del chat: Sprint 1 completo, módulo AC o reducción por capacidad, (3) administración inicial frente a HU-21 completa. Recomendaciones: mantener web responsive, planificar el Sprint 1 completo conservando responsables y limitar inicialmente administración a productores, usuarios y productos, posponiendo pedidos y reseñas con trazabilidad.
- Acuerdos: ninguno nuevo de producto a la fecha de esta entrada; las preguntas siguen pendientes. Se conserva la instrucción expresa de no implementar. Nombre público, PO y fechas no se inventan ni se fuerzan como requisitos para esta primera consulta.
- Investigación técnica preliminar: consultada documentación oficial de React sobre inicio de aplicaciones y TypeScript, Vite sobre plantillas, NestJS sobre autenticación/autorización y Prisma sobre transacciones. Sirve para fundamentar una recomendación posterior, no para elegir stack antes de conocer restricciones. Fuentes: https://react.dev/learn/creating-a-react-app ; https://react.dev/learn/typescript ; https://vite.dev/guide/ ; https://docs.nestjs.com/security/authentication ; https://docs.nestjs.com/security/authorization ; https://www.prisma.io/docs/orm/fundamentals/transactions . No se fijaron versiones ni se instalaron paquetes.
- Queda: recibir respuestas, registrar acuerdos y discrepancias con el documento, recomendar el stack adecuado con sus razones y límites, y comprobar el criterio de T-002 antes de marcarla completa. Las reglas detalladas de autenticación y los flujos corresponden a T-003.
- Prompt para retomar: "$real-use siguiente T-002: continúa desde las respuestas a la consulta de plataforma, alcance y HU-21; registra acuerdos y recomendación de stack, sin implementar código."

## 2026-11-04 · Acuerdos de T-002 y recomendación de stack

- Respuestas del usuario: (1) «Mantener web responsive; stack sin imposiciones», (2) «Sprint 1 completo: HU-01 a HU-09 y administración», (3) «Recomendado» para la propuesta de administración inicial y aplazamiento de pedidos/reseñas. Se registra como aceptación de esa opción concreta, no de una tecnología aún no recomendada.
- Hecho: actualizados PROJECT.md, TASKS.md y DECISIONS.md con acuerdos D-003 y D-004; conservados historial, Word, backlog y responsables. Documentados alcance de preparación, exclusiones funcionales y recuperación de criterios de HU-21 en Sprint 2 (pedidos) y Sprint 3 (reseñas). HU-21 no se declara completa en Sprint 1.
- Stack recomendado R-001: frontend Next.js (React) con TypeScript, API NestJS/Node.js, PostgreSQL y Prisma. Se recomienda por catálogo público/SEO, paneles, separación de capas, permisos y transacciones. Coste reconocido: dos aplicaciones y base de datos, aprendizaje del equipo aún desconocido; las 90 h originales no se validan. La alternativa React/Vite requiere planificar renderizado/indexación del catálogo. Propuesta sin aceptación expresa, instalación ni versiones elegidas.
- Fuentes técnicas: documentación oficial de React, Next.js (componentes de servidor/cliente y metadatos), NestJS (módulos y autorización), PostgreSQL y Prisma (transacciones), enlazadas en PROJECT.md. Consultadas el 2026-11-04. La recomendación es una valoración del agente, no una exigencia del documento.
- Verificación: lectura posterior y comprobaciones de estados, IDs únicos, dependencias y referencias. T-002 figura una sola vez, hecha; T-003 y T-004 permanecen pendientes. Word sin cambios, SHA-256 `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`. Inventario: DOCX original y cuatro Markdown; no se creó código ni configuración de aplicación.
- Limitaciones: revisión documental, sin pruebas de producto ni validación formal del PO. Nombre público, identidad del PO, fechas, estimaciones, experiencia del equipo y reglas detalladas continúan pendientes; no impiden concluir la definición inicial de plataforma y alcance, y no se presentan como acuerdos. El stack es una recomendación.
- Queda: T-003, redactar la especificación del Sprint 1 acordado y precisar reglas de autenticación, permisos, datos y servicios necesarios. No se inició esta tarea ni se autoriza implementación por cerrar T-002.
- Prompt para retomar: "$real-use spec: retoma T-003; lee .cru/PROJECT.md y la última entrada de .cru/LOG.md; especifica el Sprint 1 acordado sin implementar código."

## 2026-11-04 · T-003 y borrador de especificación del Sprint 1

- Petición: continuar con el siguiente paso, T-003; se conserva la restricción de no implementar código. Leídas la operación spec de Real Use, las fuentes `.cru/`, la cadena de instrucciones aplicables y los criterios originales HU-01 a HU-09 del Word.
- Cambio de contexto encontrado: existen ahora README, manifiestos npm, `apps/web`, `apps/api`, scripts y configuración de VS Code. Se inspeccionaron en lectura sus puntos de entrada, schema/migración inicial y contratos; no se atribuye su creación a esta sesión. La única funcionalidad comprobable por lectura es la pantalla local de conexión, `GET /health` y `DevelopmentMarker`. No se ejecutó ni verificó el entorno. Git sigue informando que no es un repositorio.
- Hecho: creado `.cru/specs/sprint-1.md` como borrador revisable para HU-01 a HU-09 y HU-21 parcial. Incluye flujos, errores, roles/propiedad/visibilidad, estados, bajas lógicas, concurrencia, modelo de datos propuesto, navegación y contratos API futuros, criterios por historia, casos límite y dependencia T-003 → T-004. Conservados Word, backlog e historial; corregidas afirmaciones de PROJECT.md que ya no describían la base actual.
- Consultas enviadas con opciones y recomendación: P-01 sobre productor pendiente (recomendado: preparar perfil/productos privados), P-02 sobre tiempo real (recomendado: actualización automática con objetivo de cinco segundos) y P-03 sobre moneda/cantidades (recomendado: DOP, decimales por peso y enteros por unidad). Sin respuesta registrada todavía; T-003 queda en curso. Las partes dependientes no se presentan como acordadas.
- Propuestas técnicas: sesiones opacas, hash Argon2id, caducidades y límites explícitos, recuperación de un uso, cargas verificadas, integridad y control de versiones. Consultadas guías oficiales OWASP sobre autenticación, recuperación, sesiones y carga de archivos; enlazadas en el borrador. Los parámetros numéricos son propuestas del agente, no obligaciones atribuidas a las guías ni al Word.
- Verificación documental: presencia y consistencia de secciones S1-01 a S1-09 y S1-21, rutas existentes frente a futuras, tareas/estados/dependencias y enlaces locales. SHA-256 del Word sin cambios: `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`. Solo se editaron Markdown de `.cru/` en esta sesión.
- Limitaciones: no se ejecutaron build, typecheck, lint, pruebas funcionales, migraciones ni revisión visual de UI; no corresponden a esta entrega documental. PO, prototipos, fechas, proveedores y decisiones consultadas siguen pendientes. La matriz exhaustiva y el orden concreto de implementación pertenecen a T-004; no se crearon tareas duplicadas del backlog.
- Queda: incorporar respuestas P-01 a P-03 y revisar la especificación para terminar T-003. Los módulos funcionales, HU-21 parcial y la DoD no se marcan realizados.
- Prompt para retomar: "$real-use siguiente T-003; lee .cru/specs/sprint-1.md y las respuestas a P-01 a P-03; registra lo acordado y completa la revisión documental, sin implementar código."

## 2026-11-04 · T-003 completada con decisiones de producto

- Respuestas del usuario: P-01, «Preparar perfil y productos privados; publicar al aprobarse (recomendado)»; P-02, «Actualización automática de catálogos abiertos, objetivo máximo 5 segundos (recomendado)»; P-03, «DOP; cantidades decimales por peso y enteras por unidad (recomendado)». Registradas como D-005, D-006 y D-007.
- Hecho: incorporados acuerdos a specs/sprint-1.md y PROJECT.md; concretados permisos de productor pendiente, visibilidad tras aprobar, validación de cantidades por unidad y moneda DOP. Actualización automática de catálogo/detalle con objetivo de cinco segundos desde el cambio confirmado; condiciones de medición propuestas, pendientes de ampliar en T-004. Eliminadas referencias actuales a preguntas sin respuesta; preservado el historial de consultas en esta bitácora.
- Revisión: S1-01 a S1-09 y S1-21 cubren los criterios documentales del alcance, incluidos estados de productor, permisos ajenos, registro duplicado, sesión/recuperación, agotados, cantidades negativas, bajas lógicas y concurrencia. HU-21 sigue parcial; pedidos y reseñas permanecen aplazados. Datos, rutas futuras y detalles técnicos se identifican como propuestas; no se confunden con la base existente ni con aceptación de todos los parámetros por el usuario.
- Comprobaciones: lectura de los cinco Markdown de seguimiento, enlaces locales, IDs únicos, dependencias y estado T-003 hecha/T-004 pendiente; comprobación de ausencia de preguntas obsoletas en especificación y PROJECT.md; SHA-256 del Word intacto `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`. Solo se editaron archivos Markdown de `.cru/`.
- Limitaciones: no se ejecutaron pruebas funcionales, typecheck, build, lint, migraciones o revisión visual de UI. Cerrar la especificación no acredita HU implementadas ni la DoD del producto; proveedores, prototipos, PO y propuestas técnicas pendientes continúan registrados.
- Queda: T-004, matriz detallada de criterio/comprobación y orden de implementación. No se inició T-004 ni se autorizó código por responder las consultas.
- Prompt para retomar: "$real-use siguiente T-004; lee .cru/specs/sprint-1.md y la última entrada de .cru/LOG.md; prepara la matriz de verificación y el orden de implementación, sin implementar código."

## 2026-11-04 · T-004 completada: matriz y secuencia para revisión

- Petición: «Siguiente paso»; retomada T-004 según dependencias, sin levantar la restricción de no implementar. Releídas las instrucciones Real Use aplicables, PROJECT.md, TASKS.md, decisiones y continuidad; consultados especificación, Word, README, manifiestos y configuración de comprobaciones.
- Hecho: añadidas secciones 12 a 16 a specs/sprint-1.md: matriz individual de los 69 criterios originales de HU-01 a HU-09 y HU-21, diez AX de acuerdos/casos transversales, diez RNF, seis condiciones DoD, protocolo de evidencia y responsables, scripts existentes y nueve bloques B0 a B8 con dependencias y salidas observables. Métodos propuestos distinguen integración, flujo navegador, visual, medición, PO y revisión de otro integrante.
- Cobertura: HU-21.C04 conserva ocultación de productos en Sprint 1 y reseñas aplazadas a Sprint 3; HU-21.C05 conserva usuarios en Sprint 1 y pedidos aplazados a Sprint 2. No se marcan completos estos criterios compuestos ni la historia. AX-02 concreta ensayo propuesto para objetivo de cinco segundos (latencia completa, muestras, condiciones y reconexión); no se afirma medido.
- Comprobaciones propias: extracción OOXML de criterios en orden y comparación de sus IDs con las 69 filas de la matriz, coincidencia uno a uno sin duplicados; recuento de diez AX, diez RNF, seis DoD y nueve bloques; inspección de package.json raíz y workspaces, tsconfig y ESLint para confirmar scripts y límites; comprobación de enlaces, referencias y estados/dependencias del seguimiento. Lectura posterior de los cinco Markdown.
- Integridad: Word con SHA-256 `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`, sin cambios. Conservados backlog y actas originales. En este trabajo solo se editaron Markdown de `.cru/`; no se tocó código, configuración, migraciones o datos locales.
- Límites: no se ejecutaron typecheck, build, lint, tests funcionales, UI, servicios o migraciones. Estos resultados son cobertura documental, no pruebas de producto aprobadas. Metas RNF, parámetros técnicos, PO, revisión ajena, prototipos, proveedores, repositorio y entorno de pruebas conservan sus pendientes registrados; no impiden completar esta tarea de planificación.
- Decisiones: R-003 documenta el plan como propuesta revisable, sin nuevas decisiones de producto ni asignaciones. T-001 a T-004 hechas; no se crean tareas de implementación por defecto.
- Queda: revisar/concretar B0 (datos y contratos) si se continúa solo documentación. Abrir una tarea y comenzar código requiere una petición posterior que lo autorice; primer bloque B0 propuesto, sin iniciar. La DoD y las HU funcionales siguen sin acreditar.
- Prompt para retomar sin ampliar alcance: "$real-use spec: revisa B0 de .cru/specs/sprint-1.md y concreta los datos y contratos pendientes, sin implementar código."

## 2026-11-04 · T-005 completada: diseño de B0

- Petición: «Siguiente paso», tras la propuesta de concretar B0 sin código. Registrada T-005 documental, dependiente de T-004; no se interpreta como autorización de implementación.
- Hecho: creado specs/b0-datos-contratos.md con diez secciones: alcance/base, decisiones técnicas, diccionario de datos, nueve invariantes/transacciones, entradas/vistas, operaciones API, sesión/CSRF/actualización, catálogos/fixtures, migraciones futuras y revisión/continuidad. Enlazado y afinado el resumen de Sprint 1 sin alterar matriz, acuerdos ni backlog del Word.
- Diseño: campos públicos/privados y propiedad explícitos; UUID/correo único, DOP y precisión por unidad, validación decimal antes del posible redondeo SQL, CHECK/FK frente a condiciones del servicio, bloqueo/versiones, descarga de media controlada y actividad separada del polling. D-008 registra elecciones técnicas del agente; no son nuevas respuestas del usuario. Propuestas comerciales y proveedores pendientes se mantienen como tales.
- Fuentes: schema/configuración Prisma y conexión existentes, manifiestos API/web, puntos de entrada y README; referencias oficiales PostgreSQL sobre restricciones/numeric y Prisma v7 sobre características no expresables, enlazadas en el documento. La base sigue sin modelos funcionales del Sprint 1.
- Verificación documental: referencias y estados del seguimiento; correspondencia de contratos B0 con Sprint 1 y dos refinamientos de media/actividad; siete decisiones técnicas, nueve invariantes y diez secciones presentes; matriz previa de 69 criterios conservada, sin IDs duplicados. Comprobadas huellas SHA-256 antes/después de 32 archivos fuera de `.cru/`, incluidos código, configuración y Word; sin cambios. El Word conserva `D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B`.
- Límites: solo Markdown de `.cru/` modificado. No se ejecutaron tests, build, typecheck, lint, generación de cliente, migraciones, usuarios de prueba o servicios. T-005 no acredita un B0 implementado ni casos de negocio aprobados.
- Queda: revisar el diseño si se solicita un ajuste; para avanzar funcionalmente, implementar B0 (esquema/migración y contratos) bajo una instrucción expresa de código, creando entonces una tarea concreta. B1 continúa dependiente de esa implementación. No crear más especificaciones por defecto.
- Continuidad: leer PROJECT.md, specs/b0-datos-contratos.md y esta entrada. Mantener «sin implementar código» mientras no exista una instrucción que cambie ese alcance.

## 2026-11-04 · T-006 completada: B0 implementado y verificado

- Petición: «Implementa B0 según la especificación». Autorización explícita de código para B0; registrada D-009 y T-006 dependiente de T-005. No se amplía a B1 a B8.
- Persistencia: diez entidades nuevas de negocio y enums en schema Prisma; migración 20261104000200_b0_domain generada desde el esquema inicial y completada con CHECK SQL, transacción BEGIN/COMMIT, FK e índices. Preservados DevelopmentMarker y su migración original. Regenerado cliente Prisma, sin edición manual de generados.
- Contratos/HTTP: packages/contracts (Zod 4.6.7) compartido con web/API, esquemas estrictos/tipos/catálogo de 28 rutas, validación de cadenas decimales antes del redondeo, JSON sin claves duplicadas, vistas explícitas y políticas puras de visibilidad. Pipe por ruta, parser JSON acotado y filtro con errores controlados/requestId integrados en API. Las rutas de negocio siguen sin registrar; health mantiene su contrato.
- Pruebas propias: npm test salió 0: seis casos de contratos; cuatro subcasos HTTP más contenedor (Node reporta cinco); nueve subcasos PostgreSQL más contenedor (Node reporta diez). Se repitió test:database al reforzar consumo de token con dos conexiones distintas, salida 0. HTTP usa listener efímero y health simulado; persistencia usa PostgreSQL real temporal. No atribuir esas pruebas a endpoints de negocio aún inexistentes.
- Migraciones: prisma migrate deploy probado en base vacía y en base con historial inicial más marcador; dos migraciones registradas y marcador preservado. migrate diff desde base resultante a schema devolvió 0. Verificados CHECK/FK/únicos, rollback de cuenta/perfil sintéticos, actualización condicional de versión, baja lógica conservada, posiciones/media únicas, consumo de token y acceso con cliente Prisma generado. Un ensayo inicial esperaba 23503 para DELETE RESTRICT; PostgreSQL devolvió 23001; se corrigió la expectativa de SQLSTATE sin retirar la verificación del rechazo y el ensayo posterior pasó.
- Comprobaciones: Prisma validate y generate, npm run typecheck, npm run lint y npm run build completados con salida 0. Build Next generó `/` y `/_not-found`; no se afirma UI funcional revisada. Formato aplicado solo a archivos de código/manifiestos nuevos o modificados. README y lockfile actualizados; comprobados enlaces/IDs/estado de seguimiento e integridad de fuente.
- Aislamiento: el runner ignora DATABASE_URL de desarrollo como destino; crea clúster/bases nuevas en directorio temporal comprobado, puerto libre y credencial aleatoria. Migra solo allí, cierra conexiones/cliente, detiene PostgreSQL y elimina exclusivamente su directorio temporal verificado. No se aplicó la migración a `.local/postgres-utf8/`, ni se crearon usuarios reales o seed comercial. Word conserva SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B.
- Límites: B0 proporciona fundamento; validación de propietario/transacciones de archivos y permisos de servicios se completa con sus módulos. Sin login/sesiones/CSRF reales, correo, UI comercial o medición de cinco segundos; ninguna HU ni DoD se declara completada por pasar infraestructura. Sin commits/push/despliegue o publicación externa.
- Queda: B1 (identidad y sesiones) como siguiente bloque, con tarea y pruebas propias al solicitarlo. La migración de desarrollo está preparada, sin aplicar; README aclara que F5/db:migrate la aplicarán al destino configurado.
- Prompt para retomar: "$real-use hacer: implementa B1 (HU-01/HU-02: identidad y sesiones) sobre B0; lee la especificación, README y la última entrada de LOG.md, conservando los datos locales y verificando el nuevo alcance."

## 2026-11-04 · T-007 completada: B1 y revisión visual a cargo del usuario

- Petición: continuar con B1 tras T-006. Durante el trabajo el usuario indicó dejar las revisiones visuales en Cowork para realizarlas él y continuar con verificaciones sin Cowork; D-011 persiste esa preferencia. Se detuvo esa revisión; el criterio de entrega de T-007 se ajustó a implementación y verificación automática, dejando visual/DoD pendientes.
- API: registro client/producer atómico con perfil pending, login/logout/me/actividad, Argon2id, cookie HttpOnly y token de 256 bits con hash en DB, CSRF/origen/JSON, rotación/revocación, inactividad 30 min y absoluto ocho horas; bloqueo durable de cuenta y límites acotados por IP/cuentas inexistentes. Guardas consultan rol/estado actuales; herramientas posteriores reutilizarán estos controles. CLI admin por stdin no promueve ni sobrescribe cuentas y no imprime contraseñas.
- Web: inicio con enlaces reales, registro diferenciado, acceso y cuenta por rol, errores/confirmación, expiración/cierre y actividad solo por interacción. Cookie gestionada por navegador, CSRF en memoria sin localStorage. Diagnóstico de conexión conservado en componente propio; README de debug actualizado. No se añaden pantallas ficticias de gestión/correo.
- Pruebas propias: npm test salida 0 con seis casos contratos, cuatro HTTP base, nueve PostgreSQL B0 y doce HTTP/CLI B1 (31 casos; Node informa 34 incluyendo tres contenedores). B1 prueba duplicado concurrente/normalización, rollback real mediante trigger de fixture en la base aislada, Argon2id/cookie/hash, origen/CSRF, rotación/logout, expiraciones con reloj controlado, bloqueo, CLI y no promoción, roles/estado/credentialVersion vigentes, IP no falsificable con X-Forwarded-For y requisitos de configuración de producción. Tests contra PostgreSQL real temporal y endpoints reales, no mock de registro/sesión.
- Comprobaciones finales: npm run typecheck, npm run lint y npm run build salida 0. Build Next genera inicio, /registro, /iniciar-sesion y /cuenta. Un primer lint detectó inicialización de estado en effect; se cambió a suscripción asíncrona cancelable y lint posterior pasó. No se ocultaron reglas de lint.
- Observación visual parcial anterior a D-011: registro de productor, errores de formulario/login y cuenta pending a 360 px en IAB; sin desbordamiento horizontal observado. No se completó revisión de logout visual, cliente/admin, teclado o varios navegadores, y ya no se continúa por Cowork. La revisión completa queda al usuario; no se afirma revisión independiente ni aceptación PO.
- Entorno de revisión: se respetó el Next ya abierto del usuario (PID 9388). El primer intento de preview Next detectó ese servidor y salió; se cambió a copia de la web en `.local/b1-web-preview`, API/DB temporales. Vista http://127.0.0.1:63958 disponible para revisión propia mientras el proceso 49165 siga activo; metadatos `.local/b1-preview.json`. Para detenerlo, crear `.local/b1-preview-stop`; el helper cierra solo sus recursos y clúster aislado. No se alteró el servidor del usuario ni su conexión de desarrollo.
- Limpieza bloqueada: la revisión automática rechazó el comando para borrar únicamente el directorio temporal del primer preview fallido (agroconecta-b1-41D1Po), indicando «blocked by policy». Se dejó intacto y no se reintentó su borrado por otra vía. No afecta las verificaciones de B1.
- Integridad: Word conserva SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; migraciones inicial y B0 conservan D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9. Sin migración nueva B1, seed comercial, admin real, cambios a .env existentes, commit/push o despliegue externo. Lockfile/dependencia Argon2 y .env.example actualizados.
- Queda: revisión visual completa por usuario y DoD del equipo; siguiente bloque propuesto B2 (HU-03, recuperación), sujeto a definir proveedor/buzón de pruebas para comprobar entrega real. B3 a B8 sin iniciar. No se marca HU-01/HU-02 como terminadas bajo DoD solo por aprobar código/tests.
- Prompt para retomar: "$real-use hacer: continúa con B2 (HU-03), lee la última entrada y concreta el correo de pruebas; conserva revisión sin Cowork, usa pruebas automatizadas y deja la revisión visual al usuario."

## 2026-11-04 · T-008 completada: B2 y buzón SMTP local

- Petición: `$real-use siguiente` tras B1. Skill real-use/siguiente aplicada, documentación y .cru contrastadas, siguiente bloque B2 seleccionado como T-008. Se conserva D-011: no se abrió Cowork ni se realizó nueva revisión visual; el usuario la realizará. Sin nuevas decisiones de producto necesarias ni ampliación a B3.
- Implementado: POST /api/v1/auth/password-reset/request (202 genérico, cuotas y cola separada de HTTP) y confirm (200), DTO estrictos/origen/JSON y no-store. Token aleatorio 256 bits, solo SHA-256 en PasswordReset, TTL 15 min. Enlace desde WEB_ORIGIN, fragmento en vez de query; no token en respuesta/logs ni origen construido desde Host. SMTP Nodemailer configurable, límites por IP/operación y correo, fallo operativo genérico sin destinatario/token/contraseña; token de envío fallido revocado.
- Transacción: bloqueo de User consistente con login/solicitudes, revalidación después de Argon2id, consumo único condicional, hash/credentialVersion y desbloqueo de cuenta, revocación de sesiones y demás tokens juntos. Rollback real ante fallo SQL y dos confirmaciones concurrentes comprobados. Pedir enlace no bloquea login ni cambia la contraseña. Las solicitudes revocan enlaces anteriores al despacharse.
- UI: enlace desde login, /recuperar-contrasena y /restablecer-contrasena, validación compartida, repetición de contraseña, errores recuperables/espera/confirmación y retorno a login sin sesión automática. Contraseña sin trim ni almacenamiento local. Token retirado del historial al enviar/validar formulario y conservado solo en memoria. Se reutilizan clases del formulario B1; revisión visual pendiente.
- Buzón: scripts/testing/smtp-inbox.mjs y npm run mail:inbox reciben SMTP en loopback, analizan MIME y conservan 100 mensajes en RAM, sin reenviar. Web local sin caché, texto escapado/CSP/no-referrer. Comprobación CLI propia en puertos efímeros: GET / 200, no-store, ruta ajena 404 y cierre, salida 0. README y .env.example contienen instrucciones; ningún .env existente modificado, ningún destinatario externo recibió correo por esta tarea.
- Pruebas: npm test salida 0. Siete contratos, cuatro HTTP base, nueve persistencia B0, doce HTTP/CLI B1 y once B2: 43 casos reales; Node reporta 47 incluyendo cuatro contenedores. B2 cubre respuesta equivalente/correo normalizado, recepción SMTP con enlace válido/hash/TTL, nueva solicitud/login vigente, expiración exacta/invalidación, política/DTO/origen, concurrencia/revocación/sin auto-login, rollback, rechazo SMTP y reintento, cuenta desactivada, cuotas/X-Forwarded-For, falta de SMTP y respuesta desacoplada/cierre ordenado con envío retenido. PostgreSQL/clúster, SMTP y fixtures son temporales aislados; no se migró la base de desarrollo. El primer build señaló propiedades accepted/rejected opcionales del transporte; se corrigieron y todas las verificaciones posteriores pasaron.
- Verificaciones: npm run typecheck, npm run lint y npm run build salida 0; compilación web final repetida tras reutilizar la clase field existente, salida 0. API/contratos se compilaron en la suite completa. npm audit --omit=dev salida 0 (sin avisos de producción); audit completo reporta 16 avisos moderados de la cadena minimatch/ESLint de desarrollo, sin forzar versiones mayores o cambios fuera de B2.
- Conservación: Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; migración inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y dominio B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9 intactos. B2 no añade migración. Se preservan backlog/actas/responsables; no Git, cuentas admin reales, publicación, subagentes ni limpieza de recursos anteriores.
- Límites y queda: cola de API en RAM/secuencial/acotada, sin persistencia ni reintento; 202 no garantiza entrega y una caída puede perder solicitudes. Cierre ordenado probado antes de desconectar Prisma (hook diferido a onApplicationShutdown). Proveedor externo, recepción de producción y operación durable/multiinstancia pendientes; revisión visual/teclado/compatibilidad del usuario, revisión de equipo y aceptación PO/DoD sin acreditar. No se marca HU-03 completa en fuente.
- Continuidad: T-008 [x] por implementación/evidencia propia; B3 a B8 sin iniciar. Próximo bloque B3, perfil y aprobación inicial (HU-08 y parte de HU-21). Retomar: `$real-use siguiente`; leer esta entrada y especificaciones; mantener revisión sin Cowork.

## 2026-11-04 · T-009 completada: B3, perfil/foto y moderación inicial

- Petición y seguimiento: `$real-use siguiente` tras B2, skill real-use/siguiente y documentación/.cru leídas, T-009 elegida como B3 y marcada en curso antes de implementar. D-011 mantenida: ninguna revisión Cowork ni visual nueva. Decisiones técnicas rutinarias sin otra entrevista, sin ampliar a B4 completo o subagentes.
- API: módulo producers con GET/PATCH /producer/profile; GET /admin/users, /admin/producers, /admin/producers/:id; PATCH /admin/producers/:id/status. Guardas por rol/sesión y Origin/JSON/CSRF en escritura, DTO estricto y salida explícita. Perfil incluye versión; campos de dueño/rol/aprobación no editables. Listas con conteo/filas RepeatableRead, orden estable, filtro de estado estricto y página remota vacía sin overflow del offset Prisma. Conservados endpoints de identidad/recuperación/health y contratos/migraciones.
- Transacciones: revalidar actor/sesión/credenciales/rol/estado después de bloquear User, para no escribir con un contexto anterior a suspensión/desactivación. Perfil y moderación comparten versión y lock de productor; una escritura concurrente produce conflicto, sin pérdida silenciosa. Moderar serializa sobre actor y productor, valida pending→approved/rejected o approved→suspended, requiere motivo, cambia versión y registra evento en una transacción. Reactivación sigue propuesta sin habilitar; rechazo/suspensión permiten consulta propia, no edición.
- Fotos HU-08: POST /producer/media solo purpose=profile y file; GET /media/:id con variante full/thumbnail. Límite 5 MiB antes de procesar, firmas/contenido raster real JPG/PNG/WebP, 20 Mpx/10 000 por lado/sin animación, sharp elimina metadatos/reorienta y genera WebP 1600/320. Nombres UUID y rutas privadas controladas; cuatro cargas activas y cuotas 20/15 min por usuario/IP. Carga no asocia automáticamente; el PATCH verifica own/ready/profile/caducidad/exclusividad y libera caducidad al asociar. Privacidad en cada lectura: dueño/admin o foto asociada a aprobado activo, 404 si ajena/no pública; no-store/nosniff, sin redirección a URL persistente. Solo se intenta retirar cada archivo UUID recién creado por una carga fallida, sin limpieza histórica/recursiva.
- UI: /productor/perfil con campos/validación/contacto público/foto opcional, carga/sustitución/baja al guardar, confirmación/error y recarga expresa; estados restringidos de consulta. Cuenta enlaza gestión real. /admin/usuarios, /admin/productores y /admin/productores/[id] con lista/paginación/filtro/detalle, confirmación de moderación y motivo. Workspace por rol, remonta al cambiar usuario y descarta resultados de lectura obsoletos. PATCH añadido al helper HTTP conservando llamadas anteriores; carga usa FormData sin forzar Content-Type JSON. Nuevas páginas admin con noindex y parámetro ID validado en servidor. Sin UI ficticia de catálogo/productos.
- Pruebas: npm test salida 0: siete contratos, cuatro HTTP base, nueve persistencia B0, doce B1, once B2 y catorce B3 = 57 casos reales; Node reporta 62 con cinco contenedores. Primer ensayo B3 de doce casos pasó; se reforzó con paginación extrema, sustitución/baja de foto aprobada, retirada pública al suspender, privilegios admin revocados y configuración de producción; suite final aprobada. Incluye propiedad/inyección/origen/CSRF, ediciones y moderación concurrentes, fallo SQL de auditoría (rollback de estado/versión), falso/SVG/truncado/exceso de bytes/píxeles, metadata eliminada, asociación ajena, propósito futuro rechazado y fallo de inserción de media con archivos anteriores intactos. Clúster temporal de puerto/credencial aleatorios y archivos dentro del mismo sandbox; ni migración ni cuentas/archivos de prueba en desarrollo existente.
- Comprobaciones: npm run typecheck, npm run lint y npm run build salida 0. Build web final también salió 0 tras conectar rutas admin estáticas/dinámica. Primer build detectó importación incorrecta del tipo OutputInfo de sharp; corregida. Primer lint detectó argumento de multipart sin uso; corregido y lint posterior pasó. No se presenta compilación como revisión visual. README documenta acceso/pruebas/configuración/límites; .env.example añade solo orientación de MEDIA_DIRECTORY y .env existente intacto.
- Conservación: Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; migración inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6; dominio B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9. Sin schema/migración B3, alteración del Word/backlog/actas/asignaciones, nueva cuenta admin real, Git, publicación, proveedor externo o cambios al servicio/buzón/preview previo.
- Queda y límites: revisión visual/teclado/compatibilidad del usuario (D-011), comparación contra catálogo público B5 y medición de actualización B6. Disco privado local de desarrollo, producción exige MEDIA_DIRECTORY absoluto explícito; no acredita almacenamiento compartido/backup/cuota total/limpieza automática de huérfanos. Cargas sin asociar expiran para asociación a las 24 h pero no se borran automáticamente; limpieza segura por operación futura B4. El propósito product y resto de gestión siguen pendientes. HU-08/HU-21/DoD no marcadas completas; PO y revisión de otro integrante pendientes.
- Continuidad: T-009 [x] por código y verificaciones propias. Próximo B4: productos y archivos privados (HU-07/HU-09, ocultación de productos HU-21), bajo nueva tarea. Retomar `$real-use siguiente`, leer esta entrada y especificaciones; mantener revisión sin Cowork y datos aislados. No se inicia B4 por cerrar B3.

## 2026-11-04 · T-010 completada: B4 y catálogo acordado

- Inicio: usuario pidió `$real-use siguiente` tras B3. Skill/workflow siguiente y fuentes/instrucciones aplicables leídas; T-010 marcada en curso antes de código. Sin tareas activas ambiguas, subagentes, nuevas conversaciones o revisión visual/Cowork (D-011). Se conservan seguimiento, responsables y fuente Word.
- Decisión necesaria: pregunta asíncrona de categorías/unidades con tres opciones y recomendación, continuando trabajo independiente. Usuario respondió «Usar el catálogo recomendado». D-014 registra Frutas/Vegetales/Granos/Tubérculos; Libra/Quintal por peso, Docena/Saco enteros, sin conversión. Escala tres de peso sigue detalle técnico de B0. initial-catalog/CLI añade faltantes, conserva labels/active y rechaza significado/escala de unidad incompatibles; preparación F5 incorpora CLI después de compilar. No se ejecutó sobre base de desarrollo.
- Código API: ProductsService y controladores integrados en módulo de productores. GET categories/units; CRUD propio de productos (cinco operaciones), GET admin/products y PATCH visibility. DTO/roles/Origin/CSRF y propiedad desde sesión, lecturas explícitas/snapshot/paginación estable sin overflow. Creación exige datos y una a cinco imágenes propias de producto ready/no caducadas/no asociadas; campos/asociación/orden/caducidad atómicos. Actualización preserva unidad/currency/dueño y moderación; permite categoría histórica inactiva sin reclasificar, pero rechaza nuevas selecciones inactivas. Baja lógica versionada e idempotente propia, conserva inventario/filas/media y bloquea edición. Ocultación requiere motivo y evento en transacción; repeticiones/transiciones propuestas no habilitadas devuelven conflicto.
- Precisión: se detectó durante revisión que stockSchema normalizaba 1.000 antes de conocer unidad y podía aceptar precisión no permitida en unidades enteras. DTO de producto ahora conserva precisión textual hasta validación de escala en servicio; contrato y HTTP verifican rechazo de 1.000/2.000 para docena, sin redondeo, además de negativos/límites/DOP. Respuestas siguen normalización canónica. Argon/identidad/recuperación de bloques previos conservados.
- Media: carga B3 admite ambos propósitos; reloj de expiración compartido con AuthClock. GET media verifica asociación/visibilidad real de perfil o producto y no expone archivos privados por URL persistente. Sustituir imágenes es transaccional y retiradas pierden acceso público; imágenes/fotos desasociadas reciben 24 horas de gracia. cleanupMedia/CLI simula por defecto y --apply procesa 100 caducados sin asociaciones; revalida bajo User, marca failed para impedir reasociación y retira solo archivos UUID full/thumbnail de raíz privada. Filas y referencias de productos dados de baja no se borran. Fallos de disco mantienen posibilidad de reintento; claves manipuladas se rechazan. No hay limpieza periódica ni recorrido recursivo del almacenamiento.
- UI: edición/lista propia/nuevo/detalle por ID y administración de productos, rutas propuestas reales; opciones activas e históricas, precio por unidad DOP, stock, imágenes ordenables, errores/carga/confirmación, recarga expresa y baja confirmada. Perfil/cuenta/admin enlazan productos. Moderación permite ver imágenes, filtrar ocultación/baja y abrir productos de productor desde su revisión sin pedir UUID al usuario. Helper HTTP soporta DELETE con JSON versionado; formularios preservan entradas ante fallos, rechazan cuotas/formatos inválidos y no montan datos privados para otro rol. No se añadió catálogo público ni compra ficticia.
- Evidencia final: npm test salida 0. Siete contratos, cuatro HTTP base, nueve persistencia B0, doce B1, once B2, catorce B3 y dieciocho B4 = 75 casos reales; Node reporta 81 con seis contenedores. B4 usa HTTP/PostgreSQL/archivos/CLI reales en sandbox: catálogo idempotente/compatibilidad, DTO/permisos/origen/CSRF/ownership, precisión/moneda/categoría/unidad, media ajena/de perfil/caducada/duplicada, ediciones y ocultación concurrentes, rollback de reemplazo y evento, bajas repetidas y stock cero, aprobación/suspensión y acceso directo a imágenes, filtros, limpieza seca/aplicada y clave de ruta manipulada. CLI de catálogo y limpieza seca probadas con env de base aislada, sin imprimir conexión/credenciales.
- Ajustes de pruebas: primer ensayo concurrente asumía que ganaría el primer motivo enviado; ganó legítimamente el segundo. Se corrigió para comprobar motivo real de la única operación ganadora y conservación tras editar, manteniendo expectativa de un éxito/un conflicto/un evento. Segundo ensayo de 16 casos pasó; se añadieron dos ensayos CLI/ruta manipulada y la suite completa de 18 casos pasó. Test B3 de propósito futuro se actualizó a unknown, pues product ya forma parte del alcance B4. El driver pg 8 muestra aviso de deprecación sobre consultas en un cliente ocupado durante consultas relacionadas Prisma; pruebas y transacciones pasan. No se ocultó aviso ni se actualizó a pg 9; revisar compatibilidad antes de esa futura actualización.
- Otros checks: npm run typecheck y npm run lint salida 0. API compilada por build de workspace y suite; npm run build -w @agroconecta/web salida 0 con rutas privadas nuevas y dos vistas dinámicas. Lint inicial advirtió navegación mediante location.assign; se sustituyó por recarga de datos conservando edición si falla y lint posterior sin avisos. HTML compilado de productos/nuevo confirma noindex, estado de sesión y ausencia de storageKey, sin revisión visual. JSON y dependencias de tareas F5 comprobados. README actualizado con comandos/setup/límites; .env existente no alterado.
- Conservación: Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; migración inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y dominio B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9. No nueva migración o schema, modificación de backlog/actas/asignaciones, cuenta admin real, Git, publicación/proveedor, ejecución de limpieza contra desarrollo o reintento sobre recursos antiguos. Clúster y archivos de ensayos aislados retirados solo por su helper de destino verificado.
- Queda: revisión visual/teclado/compatibilidad del usuario, integración pública de perfil/producto en B5 y ensayo del SLA de cinco segundos en B6. Disco local privado y cuotas por instancia no acreditan almacenamiento compartido/backup/cuota total/limpieza coordinada de producción. La CLI no programa trabajos ni recorre huérfanos sin registro de DB; producción/operación pendientes. No habilitadas restauración ni reversión de ocultación; propuestas no aceptadas conservadas. Ninguna HU o DoD del equipo marcada completa ni Word alterado por pruebas propias.
- Continuidad: T-010 [x], código/evidencia propia completos dentro de B4. Próximo B5: productores públicos, perfil/catálogo y detalle de producto (cuatro operaciones restantes); B6 actualización y B7/B8 integración/entrega después. Retomar `$real-use siguiente`; leer esta entrada y especificaciones, mantener revisión sin Cowork y pruebas aisladas. No se inicia B5 al cerrar este bloque.

## 2026-11-04 · T-011 completada: B5 público y selector exacto

- Inicio: `$real-use siguiente` tras T-010; skill real-use/siguiente y documentación/.cru/instrucciones web leídas. Sin tarea activa previa, se eligió B5 y abrió T-011 antes de código. Se mantuvo D-011: no Cowork, navegador, capturas ni revisión visual; revisiones propias de código y ensayos automáticos. No se usó el tab ambiental de preview anterior ni se alteró su proceso. Sin nuevas preguntas, subagentes, chats, publicación o ampliación a B6.
- API: PublicCatalogService/Controller con GET /producers, /producers/:id, /producers/:id/products y /products/:id, integrados en módulo existente. Filtros SQL de aprobado/cuenta activa/rol producer y producto no oculto/de baja con una o más imágenes ready de propósito product. Proyección por serializadores existentes, sin correo login/rol/estado privado/credenciales/motivos/versiones/storageKey. Mismos criterios por lista/ID/conteo; tener sesión admin/dueño no amplía vista pública. GET de catálogo verifica productor y obtiene total/lista en RepeatableRead; orden estable/pageSize 20/100 y páginas remotas vacías sin overflow. No búsqueda avanzada. IDs/query inválidos 400, no público/inexistente 404 genérico, catálogo visible vacío 200. Cache-Control no-store; lecturas no emiten cookie ni renuevan sesión. Media coherente con rol/estado vigente.
- Selector: checkQuantitySelection en contratos compara mediante enteros BigInt escalados dentro de la unidad elegida, con política de entrada ya existente, sin Number/conversión/reserva. Positivo, límite/precisión correctos, enteros rechazan 1.000, agotado y exceso se distinguen. Caso compartido prueba umbrales, máximos y reducción de stock. La interfaz conserva quantity como texto local independiente de recursos, sin ajustar silenciosamente al reconsultar.
- UI: tres rutas públicas propuestas, inicio/navegación/cuenta enlazan productores, perfil/catálogo y detalle con breadcrumbs y fotos reales. DOP por unidad, categoría, descripción, stock y agotados, foto opcional y contacto público; listas paginadas/vacías. Hook de lectura sin caché/credenciales, ignora respuestas obsoletas de ruta/revisión; carga visible, errores conservan datos previos marcados potencialmente desactualizados y bloquean validación de cantidad; 404 confirmado retira ficha/catálogo. Botones de actualización manual. Vista y metadatos básicos se construyen sin incrustar stock privado en HTML; UUID validado en páginas dinámicas. CSS permite wrap de navegación y tarjetas adaptables; no se atribuye a inspección visual.
- Alcance: B5 no incorpora temporizador, reconexión/enfoque ni medición del SLA; corresponden a B6. Tampoco carrito/reserva/compra/pedido ficticios, búsqueda HU-10 o restauración administrativa. Se conserva la landing y ConnectionCheck, sustituyendo alusiones a catálogo futuro por enlaces reales. Las 28 operaciones de B0 registradas no equivalen a historias/DoD completadas.
- Pruebas B5: diez casos con HTTP/PostgreSQL/media reales aislados: aprobados/activos y orden por nombre/UUID, foto opcional, perfil explícito y respuestas iguales para anónimo/admin/dueño, no públicos/inexistentes 404, vacío 200 y parentesco/paginación, detalle DOP/unidad/categoría/imágenes sin datos privados, agotados frente a ocultos/bajas, query/IDs/búsqueda futura/no-store/cookies, cambios e históricos inactivos, aprobación/suspensión/desactivación y acceso directo, consultas sin renovación de sesión y media no lista/rol revocado. Se reforzó el caso de media no lista con producto de un productor todavía aprobado, evitando que una suspensión anterior enmascarase el filtro; también cambio temporal de rol mediante fixture y restauración. Primera y segunda corridas B5 pasaron; suite final incluye todos los refuerzos.
- Evidencia global: npm test salida 0: ocho contratos, cuatro HTTP base, nueve persistencia B0, doce B1, once B2, catorce B3, dieciocho B4 y diez B5 = 86 casos reales. Node reporta 93 al incluir siete contenedores. npm run typecheck y npm run lint salida 0; API compilada por script/workspace y suite, npm run build -w @agroconecta/web salida 0. Build web final repetido tras ajuste de wrap de cabecera, correcto. HTML de inicio/productores contiene navegación y carga inicial, sin passwordHash; no revisión visual. Sigue aviso pg 8 de consultas relacionadas Prisma en cliente ocupado, ya registrado en T-010; no se ocultó ni se actualizó driver o cambió esa capa fuera de alcance.
- Conservación: Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y dominio B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9 intactos. Sin schema/migración/dependencias nuevas, cambio al .env o DB/archivos de desarrollo, seed real/administrador, backlog/actas/responsables, Git o publicación/proveedor. Fixtures/clúster/archivos se limitaron al sandbox temporal con helper de limpieza ya verificado. README y seguimiento actualizados, historial previo conservado.
- Queda: revisión visual/teclado/navegadores del usuario (D-011), actualización automática de vistas abiertas y revalidación tras foco/reconexión con objetivo <=5 segundos medido en B6. Las pruebas HTTP y selector puro no acreditan experiencia de navegador, SLA, disponibilidad/backup/almacenamiento/correo de producción, revisión ajena, PO ni DoD del equipo. No se marcan historias HU-04/HU-05/HU-06 u otras completas por este bloque.
- Continuidad: T-011 [x], implementación y evidencia propia B5 completas. Próximo B6, actualización automática y ensayo de diez cambios con medición end-to-end según AX-02, conservando selección/privacidad y sesiones sin renovación por sondeo. Retomar `$real-use siguiente`; leer esta entrada/especificación, mantener pruebas aisladas y sin revisión Cowork. No se inicia B6 al cerrar B5.

## 2026-11-04 · T-012 completada: B6 y AX-02 local medido

- Inicio: `$real-use siguiente` tras B5; skill/workflow siguiente, .cru y guía Next/instrucciones web leídos. T-012 en curso antes de código, sin ambigüedad o nuevas decisiones de producto necesarias. D-011 preservada: no Cowork, capturas o revisión visual; se anunció prueba automatizada de DOM en navegador sin interfaz. No se usó pestaña ambiental antigua ni perfil real del usuario, subagentes, otro chat, publicación o B7 adelantado.
- Runtime: extraído usePublicResource a hook dedicado y createPublicPoller genérico. Intervalo 2000 ms después de terminar petición; timeout 2500 ms. AbortController, generación y una intención pendiente permiten revalidar sin solapar peticiones de un mismo recurso ni aceptar respuestas antiguas. Documento oculto/online falso pausa y avisa; foco/visibilidad/online y botón manual exigen revalidación antes de usar cantidad como actual. Error/timeout mantienen lectura identificada desactualizada, sin éxito falso; 404 borra recurso y sigue reintentando controladamente. Limpieza de efecto retira listeners/timers y aborta, incluidas ejecuciones StrictMode que ya fueron desmontadas. Sondeo normal conserva lectura sin hacer parpadear el selector; la cantidad en estado separado se conserva ante cambios/cero/error/pausa. No-store/credentials=omit, sin ruta de actividad ni cambios a API/schema.
- Planificador: seis casos con reloj/temporizadores controlados prueban secuencia al terminar, no solapamiento lento, agrupación/aborto y descarte anterior, pausa/offline/reanudación inmediata, error frente a 404 y recuperación, timeout/respuesta tardía y desmontaje. El test transpila solo módulo local puro con TypeScript existente; tipos se comprueban por comando normal. Primera carga directa .ts emitía aviso de módulo sin type; se evitó mediante compilación explícita del módulo de prueba, sin cambiar sistema de módulos de web.
- Automatización: instalada dependencia dev playwright (no paquetes runtime de producción), usando canal msedge ya instalado y headless=true. test:realtime compila API/Next, ejecuta planificador y levanta API/Next en puertos efímeros con PostgreSQL/archivos/cuentas temporales. Escritor productor por HTTP autenticado, cliente lector autenticado en dos contextos/páginas Edge 1280×900. El build conserva su API configurada; route.fetch redirige rutas a la API real del ensayo, conservando respuestas/CORS, sin datos inventados y sin tocar .env.local. Se observan texto y atributo de stock en DOM tras render, no solo respuesta fetch. Se cierran solo navegador y proceso Next propios, luego API y clúster sandbox; ningún servicio del usuario se reinició/detuvo.
- Reloj y medición: t0 capturado por instrumentación de prueba al retornar la transacción ProductsService.update confirmada; t1 por Date.now al ver texto/atributo correctos del DOM en catálogo y detalle. Mismo host, bracket del reloj navegador 3 ms. Diez valores distintos de 9 a 0 desde stock 10, sin recarga/interacción durante muestras y selección 5.125 conservada; exceso y agotado comprobados. Todos <=5000 ms; máximo catálogo 2010 ms y detalle 1893 ms. Tabla y registro en .cru/evidence/b6-realtime.md/.json, con fecha UTC, canal/versión, volumen, puerto de prueba vía proxy y limitaciones; evidencia validada después (diez filas, cero, límites).
- Otros siete casos DOM: AX-02 diez cambios; sesión cliente sin renovación de lastUserActivityAt/absoluteExpiresAt durante sondeo; offline/reconexión inmediata conservando cantidad; pausa de visibilidad simulada y foco con revalidación; falla/red lenta y timeout con stock marcado incierto; ocultación retira detalle y tarjeta y deniega media; suspensión retira perfil abierto. La prueba de visibilidad modifica propiedad/evento del DOM deliberadamente y se identifica como simulación, no throttling real del sistema operativo. Edge 156.0.4314.58, red localhost sin limitación artificial en las diez muestras; un productor/producto. Los casos de fallo sí introducen demora/aborto controlados, separados de la tabla de latencias.
- Checks: npm run test:realtime salida 0 (seis unitarios + siete subcasos navegador y su contenedor). npm test salida 0: ocho contratos, cuatro HTTP base, nueve persistencia B0, doce B1, once B2, catorce B3, dieciocho B4, diez B5 y seis planificador = 92 casos; siete navegador adicionales = 99 distintos. Conteos Node 99 en suite regular y ocho en navegador = 107 incluyendo ocho contenedores, sin volver a sumar ejecuciones repetidas del planificador. npm run typecheck/lint y builds API/web salida 0. npm audit --omit=dev salida 0; instalación reportó avisos moderados dev, sin aplicar fixes mayores fuera de alcance. Sigue aviso pg 8 ya registrado, sin ocultarlo o actualizar driver. README explica comandos, dependencias, medición y límites.
- Conservación: Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y dominio B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9 intactos. Sin schema/migración/endpoints nuevos, cambio a .env, DB/archivos/usuarios reales de desarrollo o recursos previos, fuente/backlog/actas/asignaciones, Git/publicación/proveedor. Assets de test están en sandbox; se conserva evidencia sin cookies/credenciales/tokens.
- Queda: revisión visual/móvil/teclado/compatibilidad amplia por usuario y B7, aceptación PO/revisión de otro integrante y operación/producción/DoD en B8. Ensayo local acredita solo sus condiciones; dos segundos no garantizan cinco en redes/volúmenes arbitrarios, ni se acredita disponibilidad/backup/proveedor con estas pruebas. No se declaran HU o sprint completos por código/endpoints/ensayo. B6 no introduce carrito/compra, WebSocket, Redis o automatizaciones periódicas externas.
- Continuidad: T-012 [x] por implementación/evidencia local acordada. Próximo B7: integración, UX y compatibilidad, respetando revisión visual del usuario y distinguiendo evidencias automatizadas de aceptación manual. Retomar `$real-use siguiente`; leer esta entrada, matriz y evidencia AX-02. No iniciar B7 al cerrar B6 ni repetir pruebas ya aprobadas sin cambios o nueva incertidumbre.

## 2026-11-04 · T-013 en curso: Firestore verificado y recursos propios

- Autorizaciones: Blaze y posibles cargos, Firestore, proyecto/repositorio nuevos y cuenta terminada 814BC4 con alerta USD 10. Se crearon agroconecta-2026, Cukiti/AgroConecta privado, base Firestore us-east1 protegida, bucket privado, reglas cerradas, identidad runtime y secreto CSRF en Secret Manager. Cuenta/alerta confirmadas por herramientas; no se imprimió el secreto.
- Implementado backend Firestore con transacciones de lecturas previas/escrituras diferidas, unicidad de correo, versiones, permisos actuales y asociaciones exclusivas de media; precios/cantidades como cadenas exactas. Referencia SQL conservada. Configuración Docker/Hosting, servidor Next+Nest y CI sin credenciales Google.
- Comprobación: quince casos Firestore reales sobre emulador demo, 92 regresiones anteriores de npm test, tipos/lint/build API/web correctos; Edge sin interfaz sobre servidor combinado verificó formulario de acceso, cookie __session, recarga y logout en un origen, sin interceptar API ni revisar visualmente. Evidencia en evidence/t013-firebase.md. Word/dos migraciones intactos.
- Queda: terminar Cloud Build, desplegar y comprobar HTTPS/Storage/Firestore reales, publicar Git y observar CI. SMTP/admin productivos aún sin configurar. No se da por aprobado SLA en nube, carga/compatibilidad, revisión visual ni DoD; B7/B8 permanecen pendientes.

## 2026-11-04 · T-013 completada: hosting y Firestore reales

- Hecho: https://agroconecta-2026.web.app publicada sobre Cloud Run Next/Nest, Firestore y Cloud Storage privados. Repositorio privado https://github.com/Cukiti/AgroConecta con código y seguimiento preservados, CI Linux correcta. Blaze/cuenta/alerta conforme a D-019; máximo una instancia y mínimo cero, sin afirmar tope de gasto.
- Verificación final: emulador desde npm run test:firestore inicia/prueba/cierra con salida 0; quince casos reales (16 con contenedor). 92 regresiones previas correctas, tipos/lint/build y Edge local sin interfaz. Dos imágenes Cloud Build correctas, catálogo aditivo cargado por identidad del runtime y comprobado por conector.
- HTTPS real: test-cloud.mjs aprobó cookie __session Secure/HttpOnly reenviada, acceso, CSRF, Firestore, carga y descarga privada Cloud Storage, producto/stock cero y cierre. Limpieza restringida a datos sintéticos creada por ese ensayo, confirmación posterior de colecciones de usuarios/perfiles/productos/media vacías. No se copiaron datos de desarrollo.
- Incidencias resueltas: CSV de variables sin comillas en PowerShell produjo un primer job fallido; corregido y reejecutado correctamente. Diagnóstico gcloud en Windows PowerShell bloqueado antes de crear datos; se usó PowerShell 7 sin cambiar políticas. Sin errores de aplicación en logs de nube consultados al terminar el ensayo.
- Evidencia: evidence/t013-firebase.md, docs/firebase.md, CI 41902575505, Cloud Run revisión agroconecta-00001-95r y build final ec313f14-8888-4340-9d5b-559bd0db9b9e.
- Queda: T-014, proveedor/remitente SMTP, secretos y administrador elegido por el usuario; recuperación de nube devuelve 503 hasta configurarlo. B7/B8 y revisión visual propia del usuario continúan pendientes. No se declara SLA de cinco segundos en nube ni carga/compatibilidad/DoD; auditoría SDK con seis moderados transitivos, cero altos/críticos, registrada sin forzar versiones internas.
- Prompt para retomar: "$real-use siguiente T-014; lee la última entrada de .cru/LOG.md y docs/firebase.md. Configura el arranque operativo sin pedir secretos en el chat ni usar Cowork."

## 2026-11-04 · T-014 en curso: decisiones de correo e identidad pendientes

- Petición: `$real-use siguiente`; seleccionada T-014 por dependencia T-013 completada. Se conserva la preferencia de no usar Cowork y la revisión visual propia del usuario.
- Comprobación de lectura: Cloud Run agroconecta conserva el runtime Firestore y secreto CSRF; no hay variables SMTP ni secretos SMTP en el proyecto propio. Árbol Git inicialmente limpio. No se consultaron valores de secretos ni se enviaron correos.
- Avance independiente: scripts/deploy.ps1 ahora usa --update-env-vars y --update-secrets; gcloud documenta que --set-* elimina entradas existentes, por lo que una publicación posterior habría eliminado la futura configuración SMTP. Añadidas instrucciones de operación privada en docs/firebase.md.
- Verificación: ayuda local de gcloud confirma semántica de actualización; parser PowerShell sin errores y git diff --check correcto. No se ejecutó un despliegue, no cambió el runtime, no se repitieron suites ajenas al cambio de script/documentación. Un primer comando de edición del seguimiento emitió un error de patrón wildcard; su alternativa regex encontró la tarea y la lectura posterior confirmó T-014 única en En curso.
- Consultas enviadas: proveedor SMTP/remitente existente y dominio propio, o propuesta Brevo gratuita; nombre/correo para el administrador. Brevo es propuesta sin aceptación y no se creó cuenta ni contrató servicio. Fuente oficial consultada: https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans (plan gratuito, correo transaccional y 300 envíos diarios).
- Queda: respuesta a esas dos consultas; acceso privado a credenciales del proveedor, configuración de Secret Manager/Cloud Run, recepción real del enlace de recuperación y alta/acceso del administrador con identidad elegida. T-014 continúa [~], no se afirma un bloqueo repetido ni comprobación de correo/admin realizada. Sin commit/push por cierre de seguimiento.

## 2026-11-04 · T-014: administrador creado y SMTP conectado; cambio privado en curso

- Acuerdos: D-020, nombre Cukiti/correo developercukiti@gmail.com y proveedor existente Brevo. Usuario inició sesión en el navegador y verificó su identidad. Aprobación explícita en el punto de creación de la clave «AgroConecta-produccion-20261104», estándar, vencimiento 2027-11-04, uso del remitente verificado developercukiti@gmail.com y almacenamiento en Secret Manager. No se modificó la clave previa ni el remitente existente de la otra aplicación.
- Alta interna: Cloud Run Job agroconecta-admin-bootstrap, ejecución agroconecta-admin-bootstrap-sfnzg aprobada. Usuario creado 7cd48b6e-67f2-477f-9629-418b4cbf411b, role admin. Contraseña inicial aleatoria de 64 hex protegida en secreto bootstrap, sin imprimir ni guardar en archivos. Se retiró al runtime el acceso temporal a ese secreto después del job. test-admin-cloud.mjs salida 0 verifica login admin, me, usuarios/productores/productos y logout reales por HTTPS.
- SMTP: servidor smtp-relay.brevo.com, puerto 587/TLS, remitente verificado observado en Brevo. Usuario y clave protegidos en agroconecta-smtp-user:2 y agroconecta-smtp-password:1. Clave transferida entre las UI de Brevo y Secret Manager con valor oculto en la salida; no se usó el portapapeles ni se escribieron claves en el chat, archivos o argumentos de CLI. Usuario SMTP versión 2 comprobado con bytes exactos, sin el salto de línea que añade el pipeline de PowerShell; la versión 1 no se referencia.
- UI: Secret Manager inicialmente abierto con otra cuenta sin permisos; se seleccionó la cuenta propietaria ya iniciada, sin conceder permisos a otras personas ni modificar el proyecto teika-fusion que aparecía en otra pestaña del usuario. Brevo/Secret Manager confirmaron clave activa y versión habilitada; vista con clave completa cerrada y variables temporales del navegador vaciadas.
- Configuración Cloud Run: revisión agroconecta-00002-vsb lista, tráfico 100 %, mismo contenedor validado; tres variables SMTP públicas y dos referencias de secretos añadidas sin borrar CSRF. Permiso runtime SecretAccessor únicamente sobre cada secreto SMTP. deploy.ps1 conserva configuración con --update-env-vars/--update-secrets.
- Ensayo de recuperación: verify-recovery-cloud.mjs inició una sesión anterior y solicitó un correo real a la cuenta administrativa; respuesta 202. No se observaron RESET_DISPATCH_FAILED en la consulta de logs realizada. Se pidió al usuario completar entrada/confirmación de su propia contraseña desde el correo; el navegador exige ese paso manual. El script espera credencialVersion incrementada, token consumido y sesión anterior rechazada; no conoce la contraseña nueva ni lee el enlace.
- Queda: confirmación del usuario y comprobación del resultado de recuperación. No declarar entrega efectiva, cambio o acceso con contraseña nueva antes de esa evidencia. No se ha hecho commit/push de estos cambios.

## 2026-11-04 · T-014 completada: recuperación real y acceso de Cukiti

- Hecho: SMTP Brevo conectado con clave dedicada aprobada, usuario/clave en Secret Manager, revisión agroconecta-00002-vsb. Administrador Cukiti/developercukiti@gmail.com creado internamente; contraseña inicial aleatoria privada, permiso temporal retirado y versión bootstrap deshabilitada al establecer la contraseña propia. La versión SMTP user con salto de línea quedó deshabilitada y solo se usa la versión exacta 2.
- Prueba real: test-admin-cloud.mjs salida 0 para login/lecturas administrativas/logout; verify-recovery-cloud.mjs salida 0 para correo solicitado, credentialVersion incrementada, reset consumido y sesión anterior rechazada 401. Recepción y entrada de contraseña realizadas por el usuario y comunicadas como correctas, sin compartir contraseña ni enlace. Una lectura intermedia precedió a la confirmación; no se dio por aprobada hasta obtener la evidencia posterior.
- Observación del navegador: el usuario accedió en https://agroconecta-2026.web.app/cuenta; la UI mostró Hola, Cukiti, developercukiti@gmail.com, Administrador y enlaces de administración. Su sesión quedó abierta. No se operaron sus campos de contraseña ni se tomaron revisiones visuales Cowork.
- Código operativo: deploy.ps1 actualiza variables/referencias de secretos de forma aditiva; parser de PowerShell y ayuda gcloud revisados, Node syntax de diagnósticos, npm run lint y git diff --check correctos. No se cambió código de aplicación/contratos ni se repitieron suites sin cambios. No se hizo commit/push automáticamente al cerrar.
- Evidencia: evidence/t014-operacion.md y docs/firebase.md actualizados; D-020 ampliada por aprobación de clave/remitente. T-014 [x]. Word, migraciones, datos SQL locales, proyecto ajeno teika-fusion, remitente y clave Brevo anteriores conservados. Sin plan de pago adicional ni nuevas cuentas de terceros.
- Queda: B7, integración/UX/compatibilidad, y B8/DoD. Se mantienen los límites de cola SMTP en memoria, uso de remitente Gmail sin dominio propio autenticado, cuota/coste y SLA de nube no demostrados. Ninguna HU o Sprint completo se da por aceptado por esta puesta en marcha.
- Prompt para retomar: "$real-use siguiente; lee .cru/PROJECT.md, la última entrada de .cru/LOG.md y la especificación. Continúa B7 sin Cowork y conserva las decisiones Firebase/Firestore y la configuración SMTP."

## 2026-11-04 · T-015 completada: B7 integrado y dos correcciones verificadas

- Petición: `$real-use siguiente`; elegida T-015/B7 después de hosting y arranque operativo. Conservados cambios locales T-014, usuario/contraseña/SMTP reales, Firebase/Firestore/Storage y preferencia sin Cowork. No se usó Computer Use ni sesiones del usuario en B7.
- Implementado: npm run test:integration, compilación explícita con API relativa y fixture Next/Nest en puerto efímero, Firestore demo, media nueva temporal y SMTP local RAM. Cuatro recorridos de cliente/productor/admin por navegador: registro, perfil, carga raster y producto privado, aprobación, catálogo/detalle, cero/sondeo/selección, dos editores/conflicto, suspensión, recuperación por correo y reingreso, error/foco/teclado, cliente denegado en UI/API administrativa. Sin respuestas simuladas, correo externo ni datos de nube.
- Hallazgos reales: categoría de un producto editado quedaba vacía al sustituir opciones cargadas asíncronamente y bloqueaba el guardado. Estado controlado, recarga sincronizada y error asociado por aria-describedby. Salto al contenido no enfocaba main; añadido tabindex -1 a destinos y 0 al enlace, también necesario para inclusión de ese enlace con Tab en el port WebKit Windows. Ensayo mínimo aislado confirmó la diferencia y el recorrido final exige foco, no solo scroll.
- Verificación final: npm run test:integration salida 0; cuatro casos completos, Node reporta cinco contando contenedor. Edge 156.0.4314.58, Chrome 156.0.8078.80, Firefox Playwright 157.0, WebKit Playwright Windows 27.2. 84 comprobaciones registradas, incluidas 72 de no desbordamiento a 360/768/1280 × 900. Axe 4.14.0 (solo desarrollo), 28 análisis, cero infracciones detectadas y ocho incompletos de contraste en registro/errores de login. Tipos/lint/build API/web y seis unitarios de sondeo correctos. CI configurada para Chromium en Linux tras build, sin afirmar ejecución remota nueva.
- Ensayos fallidos previos: se ajustaron selectores de prueba a textos reales, distinción del anunciador de Next y región/formulario de contraseña; no se consideraron bugs de producto. Fallos reales de categoría y foco sí se reprodujeron antes del arreglo. WebKit omitía enlaces con Tab/Alt+Tab sin tabindex explícito; no se marcaron aprobados esos intentos ni se usó foco programático para ocultar el fallo.
- Evidencia: evidence/b7-integracion.json y evidence/b7-matriz.md, esta última conserva 69 IDs únicos de criterios fuente más diez AX y diez RNF, con evidencia histórica/no reejecutada, nueva y pendiente. README documenta ejecución y límites. Word SHA-256 D4BD7B3B604FC6E125A10C7AD081F69257593474E8A87B9E4BB478BFCFF92A9B; inicial D2541DCD9222240A08F51A11E341539EF234EC8941DA26FC295C5A4A72AA9CE6 y B0 847FEA350831947A7E44301CC976389341242C890D6C419A1EF4880073D12EA9 intactos.
- Queda: B8, revisión ajena/PR/aceptación PO según DoD y publicación de cambios locales; revisión visual/lector de pantalla/dispositivos físicos propia del usuario, Safari real, dos versiones estables por marca, 4G/volumen/caché/perfil de carga y medición mensual. Ocho incompletos de contraste no son aprobados. AX-02 mantiene sus diez mediciones SQL históricas; B7 añade un cambio de stock por escenario, no diez mediciones Firestore ni SLA en nube. No se afirma Sprint, HU ni WCAG completos.
- Estado: T-015 [x] por alcance de integración automatizada y brechas documentadas. No se hizo commit, push, despliegue, cambio de secretos o llamadas al proyecto de otra app por cerrar B7. Próximo `$real-use siguiente`: concretar y abordar B8 respetando aceptación y evidencias pendientes.

## 2026-11-04 · T-016 en curso: PR, CI remota y preview técnico disponibles

- Petición: `$real-use siguiente`; B8 como T-016. Conservados cambios T-014/T-015. Usuario respondió que los roles están en el documento: extracción OOXML de sección 2, DoD y anexo A confirma JS/Joenny Soriano para Scrum Master/GitHub/despliegue, PO «Por confirmar» y exigencia de revisor distinto sin nombre. No se sustituyó al equipo ni se pidió nuevamente la misma decisión.
- Entrega: feature/entrega-sprint-1 y develop inicial desde main existente; commit d1c7b20 con operaciones SMTP, dos correcciones B7 y suite integrada. PR #1 hacia develop creada como borrador con el conector GitHub, sin solicitar revisores no identificados o fusionar. No cambió main.
- Verificación remota: CI pull_request 41915024272 y push 41914891174 SUCCESS en Linux para d1c7b20: tipos/lint, npm test, Firestore emulado, build y Chromium integrado. Cloud Build 7863dc2e-77d9-4a60-b133-9191dead1c2b SUCCESS; digest 67d4605e336881f627f8b723fb88c79f34ac05376b646d6f3ca401bfbd2d1737.
- Incidencia resuelta: Firebase rechazó preview pinTag sobre agroconecta porque live no estaba fijado. El script se detuvo, la revisión 00003-qey quedó con 0 % y se retiró su etiqueta de ensayo; no se fijó live a un candidato incompatible. Se adaptó preview a servicio independiente agroconecta-b8-review, revisión 00001-w25, mismo digest y mismo origen temporal; mínimo 0/máximo 1, con datos compartidos y coste potencial propio documentado.
- Preview publicado: https://agroconecta-2026--b8-review-rlfg6i2f.web.app, versión Hosting 1f6a8f25169aa79e, vencimiento 2026-11-11 17:27:56 -04:00. Aviso de CLI por Firebase Auth conservado como limitación del sincronizador: no se activó Firebase Auth por inferirlo, la autenticación propia se verificó realmente.
- Smoke HTTPS salida 0: SSR/health/catálogos, registro/login y cookie Secure/HttpOnly __session reenviada, CSRF, media privada Cloud Storage, producto privado/stock cero/logout. Solo seis documentos/dos imágenes propios de prueba, borrados por el ensayo; administrador/catálogos conservados. Sin envío de correos reales o cambio de contraseña del administrador en B8.
- Conservación comprobada: tráfico vivo 100 % en agroconecta-00002-vsb y Hosting live 704f4e919215e67b sin nueva publicación; referencias de secretos idénticas antes/después y en preview. Probes en logs identifican revisión por URL, y HTML muestra correcciones solo en preview. Metadatos de comparación en .local/b8 sin valores de secretos, excluidos de Git/build.
- Documentado: docs/entrega-sprint-1.md, evidence/b8-entrega.md, matriz de seis condiciones DoD, operación/rollback y notas iniciales de AZUL/CardNET/PayPal para revisión de DS, con fuentes oficiales y DOP sin alterar. Scripts de preview y publicación viva diferenciados, dominios/imágenes acotados al proyecto y parser PowerShell/diff/sintaxis Node correctos. La configuración de entrega nueva queda en la PR para revisión; los resultados remotos del head se consultan en sus checks.
- Queda: revisión de otro integrante/PR fusionada a develop, PO identificado y aceptación, revisión visual/dispositivos y brechas B7 (ocho incompletos de contraste, Safari/versiones/4G/usabilidad); operaciones de backup/disponibilidad/cola duradera siguen sin acreditarse. T-016 [~], no Sprint/DoD completados; sin promoción del candidato a la web habitual.
- Retomar: "$real-use siguiente T-016; consulta la PR #1, docs/entrega-sprint-1.md y evidence/b8-entrega.md. Registra revisiones y aceptación reales, sin inventar PO ni cerrar DoD automáticamente."

## 2026-11-05 · T-016: configuración final en PR y CI aprobada

- Retomado por petición «Continua», con Real Use. Publicado e9295e2 con servicio de preview separado, scripts corregidos y entrega/evidencia; PR #1 actualizada mediante GitHub, abierta en borrador hacia develop. Árbol limpio tras el commit técnico.
- CI PR 42015564548 SUCCESS para e9295e2: tipos/lint, regresiones, Firestore emulado, build y Chromium integrado. Parser de ambos scripts PowerShell y diff sin errores. Preview /iniciar-sesion HTTP 200, salto al contenido presente; /login fue una ruta de comprobación equivocada (404), corregida sin cambios de producto.
- Tráfico consultado de nuevo: producción conserva agroconecta-00002-vsb al 100 %. Sin nuevo despliegue, cambio de secretos, reset de contraseña o datos de prueba nuevos.
- Queda: T-016 [~], revisión de otro integrante/fusión a develop, aceptación PO y revisión visual/dispositivos/brechas B7. Se conserva la asignación documental JS y PO «Por confirmar»; no se repiten preguntas ni se atribuyen aprobaciones. La anotación final solo registra evidencia y no modifica el candidato validado.

## 2026-11-05 · T-017 completada: especificación de iconos y árbol pixel art

- Petición `real-use spec`: identidad premium mediante iconos animados Aseprite y árbol creciente por la esquina del inicio. Leídos skill/operación spec, seguimiento e instrucciones web; inventariados inicio, cabecera, CSS, formularios, perfil, productos, catálogo y administración en código. Sin revisión visual o uso del navegador ambiental.
- Creada specs/pixel-art-animado.md: recomendación jardín editorial, storyboard de 24 frames/2,4 s, emblema y árbol de esquina diferenciados, 28 familias semánticas, mapa a 17 rutas, contratos Aseprite/atlas/PNG, estados reales, movimiento reducido, fallbacks y presupuesto por medir. Propuestas de composición y estilo no se atribuyen al usuario como aprobadas.
- Herramientas Aseprite descubiertas, no utilizadas para generar activos en una operación spec. Sin código, recursos gráficos, dependencias, pruebas funcionales, commit, push o despliegues. Revisión documental de IDs/rutas/enlaces; T-017 [x] solo por especificación.
- Queda: T-018 muestra editable y renders para revisión visual del usuario; T-019 kit tras esa revisión; T-020 integración/verificación. T-016/B8 permanece en curso con sus límites. Prompt para retomar: «$real-use hacer T-018 según specs/pixel-art-animado.md; crea la muestra en Aseprite sin integrar aún la web».

## 2026-11-05 · T-018 completada: muestra Aseprite para revisión

- `$real-use siguiente` retoma la dirección visual y la muestra propuesta en el mensaje previo; T-016 conserva su revisión humana pendiente sin confundirse con el trabajo artístico. Se movió T-018 a en curso antes de crear gráficos, y a hecho solo tras producir/verificar la muestra.
- Creados cinco originales Aseprite: árbol 192×160 con crecimiento 2,4 s y brisa 0,6 s; emblema 32×32 y producers/register/save con gestos. Tres capas editables/paleta común, total 66 frames; éxito de save separado. Dibujos por grids en Aseprite y renders revisados; sin imagegen externo.
- Exportados PNG idle, atlas horizontal fijo, JSON geométrico, tags/manifest y GIF de revisión. Exportador no incluyó tags; lectura get_sprite_info respaldó los tags separados (índices explícitos). Mesa HTML local permite reproducir/detener, inspeccionar frames, fondo verde y movimiento reducido; no usa API/datos de la app.
- Verificación: verify.py salida 0 con cabeceras/conteos/tamaños/alpha/tags/duraciones/poses estáticas. Atlas sumados 34.269 bytes, no tamaño de la colección futura. Edge headless local salida 0: reproducción, frame final/éxito, movimiento reducido, 360px sin overflow, alternancia de fondo y cero errores JS. El primer intento de actualizar la tarea falló por indexar un escalar PowerShell como carácter; se corrigió inmediatamente y se comprobó ID/estado, sin pérdida de seguimiento.
- Evidencia: evidence/t018-muestra-pixel.md y design/aseprite/README.md, originales y mesa review/index.html. Sin integración web, cambios funcionales, dependencias, nube, commits o push. Recursos de preview/administrador/SMTP conservados.
- Queda: revisión visual del usuario de la muestra, variantes claras/fondos y variante móvil artística al completar T-019; luego T-020 integración. No se atribuye aceptación visual ni se cierra B8. Retomar tras comentarios: «$real-use hacer T-019; aplica los comentarios de la muestra y completa el kit según la especificación».

## 2026-11-05 · T-021: árbol rehecho tras referencias del usuario

- Dos referencias recibidas y petición de mejora significativa con tronco/raíces formados. Se elimina grow/semilla/brote en la dirección vigente; historial de T-018 conservado. D-024 y nota de precedencia en especificación registran el cambio.
- Original nuevo tree-corner-v2.aseprite, copa continua irregular con hojas agrupadas, sombra profunda y madera bifurcada texturizada; raíces completas y fijas. Tres capas, paleta propia de 18 colores, idle 1/brisa 2–13. V1 archivada antes de actualizar exportaciones/visor; referencias preservadas localmente. Otros iconos siguen en primera versión.
- Validación Aseprite y verify.py salida 0, región inferior idéntica entre frames; prueba de visor Edge headless: árbol completo al inicio, sin control grow, brisa/idle, movimiento reducido, 360px y sin errores JS. Evidencia en evidence/t021-arbol-v2.md. No web/API/datos/secretos/hosting, commits o push.
- T-021 [x] por corrección entregada; aceptación visual sigue pendiente antes de extender la dirección a T-019. No se declaran premium aprobado, kit completo o B8 cerrada.

## 2026-11-05 · T-021 refinada: tronco y sombras V3

- Usuario pide seguir mejorando tronco/sombras/árbol. Reabierta T-021 durante el trabajo, conservada V2 en archive/v2 y creado original V3. Cuatro capas separan suelo semitransparente, madera, copa y acentos. Tronco curvo más ancho, raíces abiertas, nudo/vetas y planos de luz, contacto oscuro bajo copa y menos ruido luminoso. Árbol ya formado; únicamente follaje en brisa.
- Renders revisados y sombra intermedia demasiado geométrica descartada. Exports/manifest/visor enlazan V3. Verificador salida 0 con hash V3 941753bbc7178ca856d2c57bcba70fe613531ea618da6394034d58863a6bcdda, región inferior fija y 13 poses; prueba Edge local V3/brisa/idle/reducido/360px aprobada sin errores JS. Error inicial de lectura cp1252 corregido con UTF-8, sin contarlo como evidencia pasada.
- T-021 vuelve a hecha por refinamiento entregado; revisión estética sigue pendiente. README y evidencia t021 actualizados con historia preservada. Sin integración app, cambios de datos/secretos/hosting, commit o push. T-019/T-020 y B8 conservan sus estados.

## 2026-11-05 · T-019 completada: kit de 28 familias y árbol compacto

- «Ok me gusta continua» registra aceptación del árbol V3 (D-025) y continuación con T-019. Marcada en curso antes de dibujar, manteniendo T-016 y pendientes humanos. No se toma la aceptación del árbol como validación del kit aún no creado.
- Creadas 28 familias/56 originales Aseprite 32×32, tres capas y variantes de fondo claro/verde. Quince familias con pending/success/error, resto idle/interact; 572 frames. Nuevo emblema ligado a V3; iconos de edición/archivos/moderación/navegación con significados diferenciados y estados específicos. Árbol móvil 96×80/13 frames derivado por capas de V3 con madera preservada y acentos simplificados.
- Aseprite CLI local agrupa dibujo/cels/tags/exportación; MCP para metadatos y renders representativos. Proceso reproducible en kit/export-kit.ps1, fuentes y artefactos en carpeta nueva, sin sobrescribir muestras/historia. Corregidos espera de procesos GUI en PowerShell, clipping de cuatro familias y composición transparente de las láminas; no se ocultaron fallos ni se declararon pasados esos intentos.
- Verificación final: exportador y verify.py salida 0, 28 IDs/56 variantes/márgenes/alpha/tags/duraciones/idle/siluetas únicas y raíces móviles fijas. Atlas 45.937 bytes, móvil 9.505 bytes; no es rendimiento de web. Edge headless visor local aprobó 28 gestos, 15 pending/success, reducido/reset/32px/filtro, 360/768/1280 sin overflow y sin errores/recursos fallidos.
- Entregado catálogo local, láminas/GIF, manifest/verification/README; evidence/t019-kit-pixel.md. T-019 [x] por kit producido y verificado; revisión estética del kit nuevo pendiente. Sin cambios en apps/API, datos/secretos/nube, commits o push. T-020 siguiente integración y comprobación de estados/accesibilidad/rutas reales; no se cierra B8.

## 2026-11-05 · T-020 completada en alcance técnico: árbol y controles web

- `$real-use siguiente` selecciona integración propuesta tras T-019, preservando T-016. Leídos skill, flujo siguiente, instrucciones web y documentación Next instalada de client boundary/public/prefetch. T-020 en curso antes de código; sin agentes, otros chats o Cowork.
- Componentes PixelIcon/PixelButton/PixelLink/BrandTree y CSS; copia de 116 PNG de runtime, mapa tipado/sync reproducible. 77 puntos de uso de controles decorados, más marca, ficha y archivos; etiquetas/nombres/hrefs/handlers preservados. Árbol completo con brisa, reserva de espacio y variante móvil; fallback SSR/PNG, reduced-motion y pausa de pestaña. Guardado/carga separados y administración contextual sin éxito anticipado.
- Comprobación: tipos/lint y build API/web salida 0. Primera suite pasó tres motores, WebKit registró errores RSC de precarga; se conserva reporte fallido. PixelLink prefetch=false y segunda suite completa salida 0 en Edge/Chrome/Firefox/WebKit Windows, 100 checks/32 axe sin infracciones detectadas y cuatro incompletos color-contrast del inicio, manual pendiente.
- Ensayo específico pixel-web salida 0: carga inicial selectiva, foco/atlas, 360/768/1280 y zoom CSS 200 %, sin superposición/overflow, tamaño de árbol correcto, reduced-motion sin atlas, atlas fallido conserva PNG y JS deshabilitado conserva inicio/enlaces. Una expectativa de ensayo de ancho incorrecta fue corregida al frame real de producers, sin cambiar producto. Capturas públicas inspeccionadas, no atribuidas al usuario como aprobación.
- Evidencia t020-integracion.md/JSON, t020-pixel-web.json, t020-controles.json, capturas y primer fallo conservado. Word hash intacto, API/schema/migraciones/.env/usuarios reales/SMTP/secretos/Firebase/Hosting conservados. Sin commit/push/CI nueva/despliegue. README/comandos documentados.
- T-020 [x] solo por integración técnica y verificación indicada. Queda revisión visual del usuario y brechas externas/humanas de T-016/B8; producción/preview anterior siguen sin estos cambios. Retomar: «$real-use siguiente T-016; revisa la entrega visual local y registra revisión real antes de preparar publicación o aceptación».

## 2026-11-05 · T-016 retomada: actualizar PR y preview con entrega visual

- `$real-use siguiente` después de T-020 retoma B8, única tarea activa de entrega. Se prepara la actualización de la PR #1 y del canal de revisión existente con código y fuentes del árbol/iconos ya verificados. Es continuación de la entrega técnica B8, no push por cerrar una tarea.
- Estado consultado antes de actuar: PR #1 abierta/borrador hacia develop, head 05b7e75; live 100 % en agroconecta-00002-vsb y Hosting 704f4e919215e67b; preview agroconecta-b8-review-00001-w25, Hosting 1f6a8f25169aa79e. Sin asumir aceptación del nuevo layout o cerrar revisión humana.
- Arte fuente y muestras/referencias se preservan en Git privado; .gcloudignore excluye design/.cru/Word/.env y Docker incorpora únicamente public/pixel de runtime. Datos intermedios regenerables ignorados. Siguiente: commit revisable, CI Linux, imagen y actualización del canal b8-review, smoke y comprobación de conservación de live/secretos. Resultados reales se registrarán al terminar.

## 2026-11-05 · T-016: entrega visual en PR y preview comprobada

- Publicado código 8d9697c en la rama existente/PR #1. CI PR 42024661496 y push 42024654439 SUCCESS con tipos/lint/regresiones/Firestore/build/Chromium. Cloud Build e6b32bed-4f87-44ce-861a-6ff5934c87fc SUCCESS; digest 205e8aabff6653ae041880302999c315c2fdf6b4d83bc7cee70e08bd38f1dda3. Inputs comprobados: 116 PNG runtime y sin fuentes/seguimiento/Word/entornos; contador inicial corregido por separadores Windows, sin cambio de paquete.
- Servicio preview existente actualizado a agroconecta-b8-review-00002-hb7, Hosting f32d4970f4f42578 fijado por tag, misma URL y vencimiento 2026-11-12 08:15:37 -04. Sin despliegue vivo. Advertencia Firebase Auth conocida sin ocultar; autenticación propia comprobada.
- Smoke HTTPS de sesión/CSRF/Firestore/Storage/producto/stock/logout salida 0 y limpieza propia terminada. Prueba Edge remota de recursos SHA256, layout/variantes 360/768/1280, foco y movimiento reducido salida 0; espera de currentSrc corregida tras un primer fallo de sincronización de ensayo, sin modificar app. JSON/captura en evidence/b8-pixel-preview.*.
- Comparación de referencias secretas y tráfico antes/después correcta: live agroconecta-00002-vsb 100 %, Hosting 704f4e919215e67b y HTML previo conservados. No correo/reset de contraseña real, nuevos servicios/planes, merge o revisiones atribuidas. Preview sigue compartiendo datos con producción.
- Entrega/evidencia actualizadas con candidato visual; registros de T-018/T-020 se preservan como hechos de sus sesiones locales anteriores. La anotación posterior es documental y no altera el código/imagen validados. T-016 [~]: revisión visual/contraste del layout nuevo, revisión ajena/merge, PO por confirmar/aceptación y brechas externas de B7/B8 pendientes. No se vuelve a preguntar por los roles ni se cierra DoD automáticamente.

## 2026-11-05 · T-016: contraste del inicio comprobado; propuesta administrativa cancelada

- Usuario cancela creación interactiva de administradores antes de implementación y pide continuar Real Use. Git limpio al retomar; solo lecturas en el turno interrumpido, ningún proceso de creación/edición pendiente. D-027 conserva esa cancelación, sin crear tarea nueva o añadir función no solicitada.
- Retomada T-016, única activa; PR #1 sigue borrador sin revisiones. Diagnóstico de los incompletos de contraste del preview: todos señalan el punto decorativo aria-hidden de hero-tag, razón nonBmp, no infracción. Se verifica su carácter no interactivo y la información completa en texto contiguo.
- Nuevo script de lectura check-home-contrast.mjs y evidencia b8-contraste.md/JSON. Edge/Chrome/Firefox/WebKit pasaron colores computados de textos en inicio, hover CTA y foco: mínimo 4,702:1 textual y contorno 4,211:1/3px. Una invocación inicial falló por usar página sin contexto explícito requerido por Axe; corregida y repetida, sin cambiar app o filtrar resultados.
- Caso técnico de contraste del inicio resuelto en su alcance; no WCAG global/aceptación estética o cierre de brechas B7. Sin backend/UI/cuentas/correo/datos/permisos/secretos, despliegue o cambio de código de aplicación. T-016 [~] por revisión visual del usuario, revisión ajena/merge y aceptación PO aún no comunicadas. Evidencia preparada para la PR; no se avanza a otro Sprint o publica live por inferencia.

## 2026-11-05 · T-022/T-023: conceptos de fondo y corrección administrativa

- Usuario pide spec/opciones e imágenes y, expresamente, corregir Revisar tras Usuarios/Productores y otros bugs. Leídos Real Use/spec, instrucciones web/Next y skill imagegen. Separadas propuesta gráfica y corrección funcional; T-016 preservada. No se usan agentes, Cowork o funciones administrativas canceladas.
- T-022: tres fondos generados por image_gen integrado (sin CLI), inspeccionados y copiados a design/backgrounds con originales conservados en generated_images. Prompts exactos registrados. A jardín en márgenes recomendado, B valle al amanecer y C papel/surcos; 1672x941 y ~1,6–2 MB cada PNG, conceptos sin optimizar ni aplicar a la web. Especificación fondos-y-vida-visual.md, pregunta opcional de preferencia presentada; no se interpreta silencio como selección.
- T-023: reproducción real Edge falló antes de arreglar, tras limpiar selected y volver al href del detalle actual. Corregidos enlaces de sección/URL, reinicio por ruta y selección al revisar, también después de filtrar; navegación modificada no interceptada. Conservada apariencia de botón. Fuentes y endpoints de negocio intactos.
- Verificación final: build/TS/lint y suite integrada Firestore demo/SMTP RAM aprobados en Edge/Chrome/Firefox/WebKit Windows; 108 checks/32 axe sin infracciones detectadas, incompletos conservados. Regresión de secuencia reportada, filtro+Enter e historial Atrás/Adelante. Reproducción fallida y ensayo final en evidence/t023-*.json; detalles t023-navegacion.md.
- Estado: T-022 y T-023 completan propuesta y corrección local comprobadas; T-024 pendiente de fondo elegido e integración posterior. Se prepara entregar el bug al preview existente en T-016, sin activar imágenes o publicar live; resultados remotos se registrarán después. Sin nueva creación/invitación administrativa, schema, secretos o datos reales.

## 2026-11-05 · T-023 entregada en preview; fondo A elegido

- Publicado código a0abc9c en la misma PR #1; CI 42031021866/42031013004 y Cloud Build e4161297-ff8f-448b-8185-29780be893b6 SUCCESS. Preview existente actualizado a revisión agroconecta-b8-review-00003-xld, imagen 13d8218066daa9125a9a826d069fe7b3cb622ca10f130926053b1f1956c99830, Hosting d57c95a71f36a5ac y caducidad 2026-11-12 09:02:40 -04. Sin promoción a live.
- HTTPS de lectura aprobado: bundle administrativo con nueva navegación, salud Firestore, anónimos 401/navegador requiere login, árbol hash idéntico y fondos sin activar. Regresión autenticada hecha en ensayo aislado, sin usar contraseña/sesión real o crear nuevos administradores. Metadatos comparados: referencias secretas idénticas en ambos servicios y producción agroconecta-00002-vsb 100 % / Hosting 704f4e919215e67b conservados. Aviso Firebase Auth conocido sin alterar identidad propia.
- Usuario responde «A · Jardín en los márgenes (recomendado)» a la consulta que aclaraba solo elegir propuesta. Registrada elección A en spec/decisiones/README; T-024 pendiente de integración, sin nueva pregunta de estilo. PNG/prompts preservados; no se copian fondos a public o nube durante spec. README de opciones añadido después del commit de aplicación y anotaciones finales solo documentales.
- T-022/T-023 [x]; T-016 sigue [~] por revisión humana/DoD y T-024 es la próxima implementación de diseño. Evidencia t023-preview.json y t023-navegacion.md actualizada; PR borrador, sin merge/revisión ajena/aceptación inventada. No se promete ausencia de bugs fuera de los flujos comprobados.

## 2026-11-05 · T-025: recordatorio de alcance del prototipo

- Petición Real Use spec: solo lo básico debe funcionar para presentar la idea que se desarrollaría después; usuario confirma que vamos bien. Se registra como prioridad duradera, sin iniciar código o otra entrevista.
- PROJECT destacado, D-029, nota de tareas y specs/alcance-prototipo.md: claridad/presentación/estabilidad de demo, conservar avances y funciones básicas, soluciones y verificaciones proporcionales, no ampliar módulos/infraestructura/garantías de producción por iniciativa. Seguridad de cuentas/datos y honestidad de simulaciones se mantienen.
- Se conserva Word/backlog/DoD/evidencia histórica, sin inventar aceptación o cumplimiento. Sus pendientes de producción no son un bloqueo automático para mejoras autorizadas del prototipo. T-024 fondo A sigue como próxima mejora visual; no se implementa en este turno spec.
- Verificación documental, sin pruebas funcionales porque no hay cambio de producto. Sin commit/push/despliegue/servicios/cuentas o edición de fuentes de la aplicación. El cambio previo de apps/web/next-env.d.ts ya existía al retomar y se deja intacto.

## 2026-11-05 · T-024 · Valle al amanecer

- Petición: siguiente, cambiando la elección A por B. Aplicada la skill Real Use y retomada T-024 dentro del alcance de prototipo D-029.
- Hecho: paisaje responsive estático en inicio con panel opaco; móvil recortado para mostrar valle detrás del árbol. Originales y árbol conservados. WebP escritorio 73.120 bytes y móvil 27.178 bytes; generador reproducible con Sharp existente.
- Verificación: build web y lint salida 0, Edge local 360/768/1280, contraste de textos de portada >=4,5:1, zoom CSS 200 %, variantes, fallback con imagen bloqueada, JS ausente y movimiento reducido aprobados. Capturas inspeccionadas por el agente; evidence/t024-fondo.md y t024-pixel-web.json.
- Decisión D-030: B sustituye A; historia previa conservada. Sin API/datos o funciones avanzadas nuevas. Posteriormente el usuario solicita actualizar la página; commit 6800fbe y preview publicados/verificados, sin alterar live.
- Entrega: CI push/PR success, Cloud Build aa286509 success y digest en evidence/t024-fondo.md; Cloud Run 00004-8pv; Hosting 5b6650754d609e78, vence 2026-11-12 09:02 Santo Domingo. Smoke remoto Edge 360/768/1280 HTTP 200; live version 704f4e919215e67b.
- Queda: revisión estética del usuario. T-016 conserva sus pendientes históricos sin frenar esta mejora de demo.
- Prompt para retomar: "$real-use siguiente: lee T-024 y su evidencia; continúa desde la revisión visual del Valle al amanecer, conservando el alcance de prototipo."

## 2026-11-05 · Publicación en el enlace principal

- Usuario pide llevar la versión más reciente al enlace principal. Se reutiliza la imagen del preview, sin recompilar.
- Servicio agroconecta actualizado a revisión agroconecta-00005-nwc, 100 % latest; WEB_ORIGIN corregido al dominio principal. Hosting usa el rewrite existente.
- https://agroconecta-2026.web.app devuelve 200 con la portada Valle al amanecer; ambos WebP responden 200 y sus tamaños coinciden con los recursos entregados. Evidencia: t024-fondo.md.
- Se conserva el cambio previo local de next-env.d.ts. Revisión estética/DoD humanas permanecen pendientes.

## 2026-11-05 · T-026 · Especificación de entrega por doble clic

- Petición: dos ejecutables para guardar/commit/push y actualizar página principal, y automatizar pasos previos necesarios.
- Leídos scripts de despliegue, workflow ci.yml, Dockerfile, ignores y seguimiento. El deploy.ps1 actual también publica reglas/índices; el flujo propuesto limitará la actualización normal al código/Hosting. Git conserva las ediciones previas de seguimiento y next-env.d.ts.
- Hecho: specs/actualizacion-doble-clic.md con tres lanzadores, orden de uso, preparación/login oficial, commit automático, CI por SHA, snapshot aislado, despliegue por digest y errores visibles. No es necesario ejecutar dev, PostgreSQL o build manual antes.
- Verificación documental; no pruebas de aplicación por tratarse de spec. T-026 completa, T-027 pendiente. Sin ejecutables implementados, commit/push o publicación en este turno.
- Prompt: "$real-use siguiente T-027: implementa los lanzadores según specs/actualizacion-doble-clic.md."

## 2026-11-05 · T-027 · Entrega por doble clic implementada

- Hecho: tres lanzadores en raíz, lógica PowerShell compartida y guía docs/actualizar-con-doble-clic.md. GitHub crea/sube commit sin force push; principal captura SHA remoto, espera CI, construye snapshot aislado y publica por digest a revisión concreta. Preparar accesos resuelve dependencias/login oficial. No se requiere arrancar servicios o build manual.
- Correcciones verificadas: borrados ya preparados no se añaden dos veces; next-env generado se excluye sin perder la edición local; ausencia de login se detecta con datos de cuenta, no con stdout vacío de auth status. Lanzadores usan ruta propia y mantienen pausa/código de salida.
- Verificación: Windows PowerShell 5.1, 44 comprobaciones aprobadas; Git temporal real y cloud/HTTP/login simulados, tres .cmd ejecutados con stubs inocuos. Evidencia evidence/t027-delivery.md y t027-delivery.json. Sin despliegue/push real en este turno.
- T-027 completa; se preservan los cambios previos. Uso: Preparar accesos si hace falta, Actualizar y desplegar a github y después Actualizar pagina principal. Revisión estética/DoD previas siguen independientes.

## 2026-11-05 · T-016 · Retoma de entrega y corrección de caché

- Confirmados PR #1 borrador hacia develop, CI de 6800fbe aprobada y revisión pública agroconecta-00005-nwc al 100 %. Actualizada la guía de entrega para distinguir la publicación vigente del historial del preview.
- La URL pública sin parámetros reproducía una portada anterior con s-maxage=31536000. Cloud Run y una solicitud pública con parámetro nuevo mostraron Valle al amanecer. El smoke anterior no comprobaba la URL exacta compartida.
- Corrección local de Cache-Control para la raíz y verificación del enlace canónico en el lanzador. 49 comprobaciones aisladas aprobadas, incluido rechazo de portada antigua. Evidencia en evidence/b8-entrega.md y t027-delivery.json.
- Queda publicar el arreglo, verificar el enlace principal sin parámetros y completar revisión humana de demo/PR y aceptación del PO. T-016 permanece en curso.
- La integración recompilada en Edge pasó con Firestore emulado, incluido el nuevo encabezado de la portada y el registro. El primer ensayo reutilizó una compilación local y se detuvo en registro.

## 2026-11-05 · T-028 · Panel del productor y compras

El usuario solicita especificar la etapa de compra y confirma pago simulado y retiro coordinado. Se revisaron las historias HU-10 a HU-16 y HU-22, las rutas actuales del catálogo y productor y el soporte transaccional Firestore. La especificación conecta los recorridos y registra los criterios del Word que quedan pendientes. T-029 a T-031 ordenan panel y carrito, checkout e inventario, y seguimiento. Esta etapa de especificación deja los cambios de aplicación para su implementación posterior.

Para retomar: `$real-use siguiente T-029`.

## 2026-11-05 · T-029 · Panel, búsqueda pública y carrito

Se implementó el panel del productor y se conectó la búsqueda paginada con el catálogo existente. El carrito guarda cantidades por cuenta, agrupa por productor y valida stock y unidades en Firestore. El modo demo se habilita explícitamente. El stock se mantiene al agregar o quitar. El enlace a pedidos comunica el estado de la etapa mientras se implementa el recorrido correspondiente.

Pasaron tipos, lint, compilación, 16 pruebas Firestore y la integración Edge con 37 comprobaciones y 11 auditorías axe. El informe registra cobertura, permisos y tamaños de pantalla. La revisión visual del usuario queda pendiente. La entrega está en local. Siguiente tarea de compras: `$real-use siguiente T-030`.

## 2026-11-05 · T-030 · Checkout simulado y creación del pedido

Cada grupo del carrito abre un resumen DOP con retiro coordinado. El backend calcula y redondea las líneas, valida la versión del resumen, relee el inventario y crea el pedido pendiente en la misma transacción que descuenta stock y retira el grupo confirmado. La respuesta queda asociada a una clave por cliente e intento. Un rechazo conserva las cantidades y el carrito.

Pasaron tipos, lint, build, 17 pruebas Firestore y la integración Edge con 41 comprobaciones y 12 auditorías axe. Se verificaron los conflictos de precio, disponibilidad, la última unidad y la repetición de solicitudes. La entrega queda en local. Siguiente tarea de compras: `$real-use siguiente T-031`.

## 2026-11-05 · T-031 · Gestión de pedidos y retiro

Clientes y productores pueden ver el listado y detalle de sus pedidos. El productor aprobado confirma, prepara, deja una nota al marcar listo y registra el retiro. El cliente puede cancelar mientras está pendiente. El productor puede rechazar en el mismo estado. La cancelación anula el pago simulado y repone stock exactamente una vez.

Pasaron tipos, lint, build, 17 pruebas Firestore y la integración Edge con 48 comprobaciones y 14 auditorías axe. El recorrido incluyó el retiro en dos cuentas y la cancelación de un segundo pedido. T-031 y la etapa de compras quedan completas en local. Continúan pendientes la revisión visual y la entrega al entorno compartido. T-016 conserva sus pendientes históricos.

## 2026-11-05 · Activación de compras en el enlace principal

El usuario pide habilitar el carrito. Publicado c207147 desde GitHub con CI aprobada. Cloud Run agroconecta-shop-c207147 recibe todo el tráfico con SHOPPING_DEMO_ENABLED=true. Se renovó Hosting para retirar la portada antigua de la caché. La URL principal devuelve 200 y private, no-store. Edge móvil comprobó catálogo y acceso al carrito. El catálogo devolvió cero productos públicos. El ensayo remoto fue de lectura. Evidencia en evidence/t031-pedidos.md.

## 2026-11-05 · Prueba real de los tres lanzadores

Preparación y commit/push completaron con código 0. El lanzador principal publicó 51d0d18 mediante Cloud Build b8f4300f-5179-45af-8657-ee4d5ee6605d y activó agroconecta-click-51d0d18-384931c3. Se detectaron agrupación incorrecta de CI bajo Windows PowerShell y error de comprobación final por Get-FileHash no disponible. Se corrigieron y se probaron la selección contra GitHub real y el verificador contra la revisión activa. La portada y ambos WebP aprobaron la comprobación. El carrito sigue habilitado. Evidencia en evidence/t027-delivery.md.

## 2026-11-05 · T-032 · Inicio según sesión y productores

Se identificó el enlace fijo «Ya tengo cuenta» en page.tsx. La cabecera conoce el estado de sesión a través de AuthProvider, pero la acción de portada no lo consulta. Se revisó la ilustración 01-catalogo.png y se propusieron tarjetas de productores, una fila de cosechas o una finca en portada. La rejilla de perfiles públicos debajo del valle es la recomendación para empezar. Se registraron T-033 y T-034. Esta etapa spec deja la aplicación para la implementación posterior.

## 2026-11-05 · T-033 · Acción de portada según la sesión

Reproducción en Edge sobre el build previo: una sesión de cliente simulada mostraba «Mi cuenta» en la cabecera y «Ya tengo cuenta» en portada. La acción de portada ahora reutiliza AuthProvider. Distingue carga inicial, visitante o sesión vencida, cuenta verificada y fallo transitorio. El productor accede a «Mi panel» con el modo demo habilitado y a «Mi cuenta» en los demás casos. Durante la comprobación de sesión se reserva espacio para la acción y el acceso a productores sigue disponible.

Build web y lint de los archivos modificados terminaron con salida 0. Edge con API simulada y build de producción aprobó siete escenarios: invitado, inicio por formulario, regreso, recarga y cierre, administrador, productor con modo demo apagado y encendido, respuesta lenta sin parpadeo a 360 px, fallo con reintento y expiración local. El ensayo reproducible de esta sesión quedó en .local/t033-home-session.mjs. La corrección está en local y la revisión visual del usuario queda pendiente. Próximo paso: `$real-use siguiente T-034`.

## 2026-11-05 · T-034 · Productores en portada

«Conoce a quienes cultivan» se añadió debajo de Valle al amanecer. Consulta la primera página del directorio público con un límite de cuatro, reutiliza la tarjeta del directorio y conserva su orden. Muestra foto en miniatura, finca, localidad y acceso al perfil. El emblema indica la ausencia de foto. Hay estados de carga, vacío y reintento. La API de Firestore selecciona perfiles aprobados y confirma que la cuenta esté activa y sea de productor antes de paginar. La sección usa ese endpoint existente.

Build web y lint de archivos modificados pasaron. Firestore aprobó 17 pruebas, incluidos perfil privado, aprobación y suspensión. Edge con API simulada comprobó una consulta paginada, cuatro perfiles en orden, miniaturas, respaldo, enlaces y navegación real a la ruta de perfil, error con reintento y resultados de cero y uno. La rejilla mostró una, dos y cuatro columnas a 360, 768 y 1280 px sin desbordamiento. Axe no detectó infracciones en la sección. Capturas de ensayo inspeccionadas en .local/t034-productores-desktop.png y .local/t034-productores-mobile.png. La verificación es local y queda pendiente la revisión visual del usuario.

## 2026-11-05 · T-016 · Verificación de la entrega pública

La portada canónica devuelve 200 con Valle al amanecer y private, no-store. La API confirma compras habilitadas y el carrito exige sesión. Se registraron Hosting 40385c0081544ffc, el commit publicado 51d0d18 y la CI del PR #1 en 9268d82. T-016 sigue en curso por la revisión y aceptación humanas. T-033/T-034 siguen en local para revisión visual. Evidencia en .cru/evidence/b8-entrega.md.

## 2026-11-05 · T-035 · Alta de mercancía del productor

La revisión de código encontró el alta dentro de Productos e inventario y confirmó que los productores pendientes pueden guardar en privado. La ruta pública del formulario y ambas listas de opciones respondieron HTTP 200. Falta reproducir el síntoma autenticado. Se registró el acceso directo y la mejora de mensajes en specs/alta-mercancia-productor.md para retomar con siguiente T-035.

## 2026-11-09 · Reanudación de Real Use

- Petición: `$real-use iniciar`. Ya existía `.cru/` con PROJECT, TASKS, LOG, DECISIONS, especificaciones y evidencia. No se creó otro seguimiento ni se implementó código.
- Estado comprobado: 33 tareas hechas, T-016 en curso y T-035 pendiente. El resumen de `scripts/resume.cjs` coincide con TASKS.md. La última entrada previa es la especificación de T-035 del 2026-11-05.
- Sin commit desde `cf0d8a2` (2026-11-05 18:25:28): `.cru/LOG.md`, `.cru/TASKS.md`, `.cru/specs/alta-mercancia-productor.md` y `apps/web/next-env.d.ts`. Este último apunta a tipos de `.next/dev` y lo reescribe Next; no forma parte del producto.
- Queda: `$real-use siguiente T-035`. T-016 sigue esperando revisión visual del usuario, revisión de otro integrante y aceptación. No hay `AGENTS.md` en la raíz; `apps/web/AGENTS.md` es el aviso automático de Next.js y no se modificó.

## 2026-11-09 · T-016 · Portada publicada, DoD abierta

El usuario eligió publicar en la demo lo que T-033 y T-034 tenían fuera del enlace principal. Ese código ya estaba en GitHub, commit `cf0d8a2`, con CI push 42121385982 en verde. `scripts/publicar-principal.ps1` salió 0. Cloud Build `565e5585-29d4-4c4b-b21f-f91da97f3224` construyó la imagen `sha256:740a6a4d5c1de74cd1377a6bfdffeb39c2e638c4e39c3de48d3b205db3ab7fc2` y el tráfico quedó al 100 % en `agroconecta-click-cf0d8a2-982c94d0`. Los cambios locales de seguimiento no entraron en la publicación.

La portada https://agroconecta-2026.web.app/ respondió 200 con `private, no-store`. Un invitado ve «Ya tengo cuenta». La sección «Conoce a quienes cultivan» carga y, con el directorio público en cero perfiles, muestra el estado vacío y el enlace a todos los productores. `/api/v1/shopping` respondió `enabled: true`. No se cierra la Definition of Done.

El usuario dio el visto bueno de esta portada el 2026-11-09. Quedan la revisión de otro integrante, el merge a develop y la aceptación del PO.

## 2026-11-09 · T-035 · Alta de mercancía

El panel `/productor` muestra **Añadir mercancía** cuando la cuenta está pendiente o aprobada, y reutiliza `/productor/productos/nuevo`. El inventario conserva su acceso. Antes de guardar, el formulario dice que hace falta una foto y si el producto quedará privado o saldrá al catálogo. Rechazo y suspensión explican el estado y no ofrecen guardar. Un fallo de categorías o de foto dice qué reintentar y conserva lo ya escrito.

`npm run test:integration` con `B7_BROWSER=Edge` salió 0: Edge 157, 51 comprobaciones y 14 auditorías sin infracciones. El recorrido cubrió el panel a 360 px, el alta pendiente privada, el alta aprobada visible en el catálogo, el fallo recuperable de categorías y de foto, la cuenta rechazada, la suspendida, el acceso sin sesión y el de un cliente. Evidencia en evidence/t035-integracion.json. La revisión visual queda pendiente. No se publicó este cambio. T-016 sigue bloqueada por la puerta humana.

El usuario dio el visto bueno del alta el 2026-11-09. El cambio sigue solo en local.

## 2026-11-09 · Cierre de sesión

- Hecho: la portada `cf0d8a2` quedó publicada y aceptada. T-035, el alta de mercancía, quedó implementada, comprobada en Edge y aceptada. T-016 pasó a bloqueada.
- Queda: revisión de otro integrante, merge a develop, aceptación y brechas B7/B8. El alta no está en la demo. Los cambios siguen sin commit en `feature/entrega-sprint-1`. No hay stash ni otro worktree.
- Decisiones: D-033.
- Prompt para retomar: "/real-use:siguiente — T-016 sigue bloqueada por revisión ajena, merge y aceptación; el alta T-035 está en local sin publicar. Lee la última entrada de .cru/LOG.md."

## 2026-11-10 · T-035 publicada en la demo

El usuario pidió siguiente. No había tarea en curso ni pendiente, y T-016 seguía bloqueada. Eligió publicar el alta. El commit `acb01a8` ya existía en local, un commit por delante de GitHub. `scripts/publicar-github.ps1` salió 0 y subió ese commit. `scripts/publicar-principal.ps1` salió 0: CI 42817243667 aprobada, Cloud Build `966ef436-b70c-488e-9743-4866dfa86804`, imagen `sha256:6e9aa80e841b51a36760a0401bbaba62f3a28a76c5332a68c0917e1bd1cc7c1d`, tráfico 100 % en `agroconecta-click-acb01a8-9a88abe4`.

La portada respondió 200 con `private, no-store`. Un invitado ve «Ya tengo cuenta» y «Conoce a quienes cultivan» en estado vacío. `/api/v1/shopping` respondió `enabled: true`. El JavaScript publicado de `/productor` incluye «Añadir mercancía». No se inició sesión de productor en la demo. T-016 no se cierra. El seguimiento de esta entrada queda en local.

## 2026-11-10 · Spec del mercado al por mayor

El usuario pidió definir, sin programar todavía, la publicación, el mercado, los pedidos a gran escala y el chat. Eligió presentaciones, productos y productores por separado, chat dentro del pedido y construcción por partes. Quedó en specs/mercado-mayorista.md, D-035 y las tareas T-036 a T-041. No se modificó la aplicación. T-016 sigue bloqueada. Prompt para implementar: `/real-use:siguiente T-036`.

## 2026-11-10 · T-036 · Diagnóstico fuera de la portada

La portada ya no muestra «Conexión del entorno» ni «Comprobar conexión». Siguen el valle, la acción de sesión y «Conoce a quienes cultivan». `connection-check.tsx` deja de usarse. La guía de depuración abre `/health` en lugar de ese bloque.

Typecheck y lint de web salieron 0. `next build` salió 0. Edge headless, con invitado y directorio vacío simulados, pasó a 360 y 1280: esos textos no aparecen, el desborde es 0 y «Explorar productores» abre `/productores`. Evidencia en evidence/t036-portada.json y las capturas t036-home-360.png y t036-home-1280.png. No se publicó. T-016 sigue bloqueada. El usuario dio el visto bueno de esta portada el 2026-11-10. Siguiente: T-037.

## 2026-11-10 · T-037 · Cuadrícula del mercado

`/productos` muestra cada producto con foto, precio en DOP, presentación (la unidad ya guardada: libra, quintal, docena o saco), productor y si se puede pedir. Si no hay ninguno y no hay filtros, dice que todavía no hay productos y enlaza a productores. `/productores` sigue siendo la pantalla de fincas. A menos de 700 px la cuadrícula es una columna. Un agotado se ve y no se puede agregar.

`npm run test:integration` con `B7_BROWSER=Edge` salió 0: 51 comprobaciones y 14 auditorías. La búsqueda pública no desborda a 360 ni a 1280, y el stock en cero muestra que está agotado. Evidencia en evidence/t037-integracion.json. No se publicó. T-016 sigue bloqueada. El usuario dio el visto bueno de esta cuadrícula el 2026-11-10. Caja y unidad llegan con T-038.

## 2026-11-10 · T-038 · Publicar por presentación

El botón principal del panel es **Publicar producto**. El formulario pide foto, nombre, categoría, presentación (unidad, docena, caja o saco), piezas, precio, stock y mínimo. Antes de guardar muestra la tarjeta y dice si quedará privado o público. Libra y quintal no salen en el alta nueva. Una libra ya guardada sigue en el mercado y se pide por peso.

`npm run test:firestore` salió 0: 17 pruebas. `npm run test:integration` con `B7_BROWSER=Edge` salió 0: 51 comprobaciones y 14 auditorías. El recorrido cubrió el alta pendiente en privado, la caja visible tras aprobar, el fallo de foto que conserva el nombre y la libra antigua listada. Evidencia en evidence/t038-integracion.json. No se publicó. T-016 sigue bloqueada. El usuario dio el visto bueno de este formulario el 2026-11-10. Siguiente: T-039.

## 2026-11-10 · Trabajo en solitario

El usuario pidió quitar la idea de que el proyecto se hace en grupo y de que otros integrantes participan. Quedó en D-036. Anderson sigue solo. Otro integrante, un Product Owner y el merge a develop ya no bloquean implementar, revisar ni publicar. T-016 sale de bloqueada por esa puerta. La bitácora anterior y el Word no se reescribieron. El usuario dio el visto bueno el 2026-11-10. La siguiente tarea de producto sigue siendo T-039.

## 2026-11-10 · T-039 · Tarjetas del productor

En Productos e inventario cada producto es una tarjeta con foto, presentación, precio, stock y el estado público, privado o agotado. El productor puede editar, corregir el stock y ocultar. Ocultar saca la mercancía del mercado y no borra los pedidos ya hechos. Otro productor no la ve ni la cambia. Un stock decimal en una presentación no se guarda.

`npm run test:firestore` salió 0: 18 pruebas. `npm run test:integration` con `B7_BROWSER=Edge` salió 0: 56 comprobaciones y 15 auditorías. La caja pendiente se ve privada; al aprobar, pública; con stock 0, agotada y aún en el mercado; al ocultarla, sale del mercado. Evidencia en evidence/t039-integracion.json. No se publicó. El usuario dio el visto bueno el 2026-11-10. Siguiente: T-040.

## 2026-11-10 · T-040 · Pedido por presentación

La ficha pide cajas, sacos, docenas o unidades enteras, desde el mínimo hasta el stock. El carrito, el checkout y los pedidos del cliente y del productor dicen la presentación, por ejemplo «5 cajas · DOP 502.50». Un mínimo no cumplido, un decimal o una cantidad mayor que el stock no se confirman. Si falta mercancía, se muestra lo que queda. Libra y quintal siguen con su regla de peso. El pago sigue simulado.

`npm run test:firestore` salió 0: 19 pruebas. `npm run test:integration` con `B7_BROWSER=Edge` salió 0: 57 comprobaciones y 15 auditorías. Evidencia en evidence/t040-integracion.json. No se publicó. El usuario dio el visto bueno el 2026-11-10. Siguiente: T-041.

## 2026-11-10 · T-041 · Chat dentro del pedido

En el detalle del pedido, el cliente y el productor ven el mismo hilo, con autor, rol y hora. Escribir no cambia el estado. Un tercero no lo lee ni lo escribe. Si el pedido está entregado o cancelado, el hilo se lee y ya no se escribe. Un productor suspendido puede leer y no escribir. El texto admite hasta 1000 caracteres y rechaza HTML.

`npm run test:firestore` salió 0: 20 pruebas. `npm run test:integration` con `B7_BROWSER=Edge` salió 0: 57 comprobaciones y 15 auditorías. Las dos sesiones intercambiaron «¿A qué hora retiro?» y «Sábado a las 9»; el ajeno vio «Pedido no disponible»; al marcar entregado, el mensaje nuevo fue rechazado y el historial siguió visible. Evidencia en evidence/t041-integracion.json. No se publicó. El usuario dio el visto bueno el 2026-11-10. No queda otra tarea del plan de mercado.

## 2026-11-10 · Cierre de sesión

- Hecho: T-039, T-040 y T-041 quedaron implementadas, verificadas y revisadas. El plan de mercado T-036 a T-041 está completo en local. No hay tarea en curso, pendiente ni bloqueada. No hay visto bueno pendiente.
- Queda: el plan queda en un commit local de `feature/entrega-sprint-1`, sin publicar. No hay stash ni otro worktree. La demo pública sigue en el alta de T-035.
- Decisiones: ninguna nueva. El pago sigue simulado y el chat es solo texto dentro del pedido.
- Prompt para retomar: "/real-use:siguiente — el plan de mercado T-036 a T-041 está revisado en local y sin publicar; no hay tarea pendiente. Lee la última entrada de .cru/LOG.md."

## 2026-11-10 · T-043 · Mercado publicado en la demo

El usuario pidió siguiente. No había tarea en curso ni pendiente. Eligió publicar el mercado. `scripts/publicar-github.ps1` salió 0 y subió `94ec7f6` (`acb01a8..94ec7f6`). `scripts/publicar-principal.ps1` salió 0: CI 42842703998 aprobada, Cloud Build `858ff311-c133-4e1e-bf55-5d82cfd36bb5`, imagen `sha256:e5143eede0664091f3af192ddcfb171d8ab72bc176d8c0db976ff842d8ae141b`, tráfico 100 % en `agroconecta-click-94ec7f6-77d0871e`.

La portada respondió 200 con `private, no-store`. El HTML trae «Conoce a quienes cultivan» y el JavaScript de la portada trae «Ya tengo cuenta». No aparecen «Conexión del entorno» ni «Comprobar conexión». `/api/v1/shopping` respondió `enabled: true`. `/productos` y `/productor` respondieron 200, y el JavaScript de `/productor` incluye «Publicar producto». No se inició sesión de productor ni de cliente en la demo. La Definition of Done no se cierra. El seguimiento de esta entrada queda en local.

- El usuario dio el visto bueno de esta demo el 2026-11-10. No hay otra tarea pendiente.
- Decisiones: D-037.
- Prompt para retomar: "/real-use:siguiente — el mercado T-036 a T-041 está publicado en 94ec7f6; no hay tarea pendiente. Lee la última entrada de .cru/LOG.md."

## 2026-11-10 · T-044 · Pantallas que se entienden al verlas

El usuario pidió que las pantallas se entiendan por inspección y que los botones queden más a mano. No hizo falta abrir sesiones: el cambio es de lectura y de posición, sobre la identidad que ya existe.

La portada dice que el productor publica por presentación y el cliente pide y coordina el retiro. El botón principal es «Ver el mercado»; «Explorar productores» sigue. El registro distingue cliente y productor en la propia opción. El mercado vacío explica que hace falta publicar y que lo pendiente no se ve. El panel, mis productos, los pedidos, el carrito, la compra, la administración y la cuenta ponen la acción principal junto al título. En el teléfono, guardar, confirmar, agregar y entrar al panel se quedan visibles al bajar.

`npm run typecheck` en la web salió 0. En local, inicio y registro a 360 px tuvieron desborde 0. La portada de escritorio muestra el valle, «Ver el mercado» y «Explorar productores». El catálogo local no se pudo recorrer con datos porque la API de esta máquina no estaba encendida; la demo publicada no incluye este cambio.

- El usuario dio el visto bueno el 2026-11-10. Publicar solo si se pide.
- Decisiones: D-038.

## 2026-11-10 · T-044 publicada en la demo

El usuario pidió publicar porque no había más cambios. `scripts/publicar-github.ps1` salió 0 y subió `74dd7fd` (`94ec7f6..74dd7fd`). `scripts/publicar-principal.ps1` salió 0: CI 42872853905 aprobada, Cloud Build `a2667f9a-eae9-4ca3-bd40-d5f6764e16a5`, imagen `sha256:96dd130791cc94016d396abf8efe617e012f719575756a936e002536c7b3a15d`, tráfico 100 % en `agroconecta-click-74dd7fd-0e8819fe`.

La portada respondió 200 con `private, no-store`. El JavaScript publicado trae «Ver el mercado», «Explorar productores» y «Si cultivas». No se inició sesión en la demo. El seguimiento de esta entrada queda en local.

- Decisiones: D-039.
- Prompt para retomar: "/real-use:siguiente — T-044 está publicada en 74dd7fd; no hay tarea pendiente. Lee la última entrada de .cru/LOG.md."

## 2026-11-11 · T-045 · Categorías al publicar un producto

Al crear un producto, el selector de categoría no tenía opciones. La demo respondía `{"data":[]}` en categorías y en unidades, y en Firestore no existían esas colecciones. Se cargó el catálogo ya acordado, sin cambiar productos ni usuarios: Frutas, Vegetales, Granos y Tubérculos, y Libra, Quintal, Docena, Saco, Unidad y Caja.

La demo ahora devuelve las cuatro categorías y las seis unidades. Anderson recargó Nuevo producto y confirmó que ya puede elegir la categoría. No se publicó código.

## 2026-11-11 · T-046 · Ver la contraseña

En crear cuenta y en iniciar sesión, junto a Contraseña, hay **Ver contraseña**. Al pulsarlo el texto se lee y el botón pasa a **Ocultar contraseña**. No envía el formulario. En local, el registro reveló y volvió a ocultar una frase; el inicio de sesión mostró la frase escrita. A 360 px el desborde fue 0. Anderson dio el visto bueno.

## 2026-11-11 · T-046 publicada en la demo

El usuario pidió publicarla. `scripts/publicar-github.ps1` subió `b6d7726` y luego `bd99496`. La primera CI, `43058927039`, falló: el servidor de paquetes no resolvió el nombre y, al reintentar, la prueba exigía un icono en el botón. Se añadió el icono de contraseña. `scripts/publicar-principal.ps1` salió 0: CI `43063163432` aprobada, Cloud Build `b7bcfacc-34fd-43d0-97b7-b27380600775`, tráfico 100 % en `agroconecta-click-bd99496-b84c44c6`. El JavaScript de `/iniciar-sesion` incluye «Ver contraseña».

- Decisiones: D-040.
- El seguimiento de esta entrada queda en local.

## 2026-11-11 · Spec · Personajes del acceso

Quedó en `specs/personajes-acceso.md` y en D-041. T-047 a T-050 están pendientes. No se dibujó ni se publicó. Prompt para implementar: `/real-use:siguiente T-047`.

## 2026-11-11 · T-047 · Personajes dibujados

El productor y el cliente quedaron en `design/aseprite/auth`, cada uno con 22 fotogramas de 96 × 128. El productor cosecha y el cliente alza una fruta. El fotograma 22 de los dos es la sonrisa de frente. Anderson aceptó el estilo del productor antes de dibujar al cliente. Falta su visto bueno del cliente. No están en la página.

## 2026-11-11 · T-050 · Prueba del acceso

`npm run test:integration` con `B7_BROWSER=Edge` salió 0 en 119 segundos. Edge pasó las 2 pruebas. Crear cuenta no tuvo infracciones de accesibilidad y no desbordó a 360, 768 ni 1280. El informe de esta corrida está en `evidence/t050-integracion.json`. El informe histórico de T-023 se dejó como estaba. No se publicó.

## 2026-11-11 · Spec · Escenario de roles

El personaje deja de elegir el rol: lo hacen las tarjetas. Habrá cuatro WebP, reposo y pose elegida, y un `RoleStage` en crear cuenta e iniciar sesión. Un administrador entra sin celebración. Quedó en `specs/escenario-roles.md` y en D-042. T-051 a T-056 están pendientes. No se generaron imágenes ni se publicó.

- Prompt para implementar: `/real-use:siguiente T-051`.

## 2026-11-11 · T-051 · Cuatro poses

Las poses elegidas salieron de las ilustraciones ya aceptadas. Las cuatro quedaron en `apps/web/public/personajes/`, a 800×1200, con fondo transparente y los pies en la misma línea. Pesan 95 KB, 92 KB, 55 KB y 53 KB. La lámina está en `evidence/t051-poses.png`. No se publicó.

## 2026-11-11 · T-052 · Escenario quieto

En crear cuenta, el productor y el cliente de reposo flanquean el formulario. En el teléfono quedan arriba, a 140 px. El formulario sigue en 560 px de ancho en escritorio y tableta. El desborde fue 0 a 1440, 1024, 768 y 360. Iniciar sesión conserva las figuras anteriores. No se publicó.

## 2026-11-11 · T-057 · Elegir el rol en el personaje

En crear cuenta ya no está «Quiero registrarme como». Primero se elige el personaje y después aparece el formulario. Productor muestra la finca y la ubicación. A 360 px el desborde fue 0. En iniciar sesión el formulario se ve de entrada y los personajes no son botones. No se publicó.

## 2026-11-11 · Publicada la elección por personajes

El código quedó en `9ef396b`. La primera CI, `43102354823`, falló por un efecto de React. La segunda, `43103333294`, falló porque la prueba aún buscaba el radio Productor. La tercera, `43112298181`, falló porque los botones nuevos no tenían icono. `43113000814` salió bien. Cloud Build `13671793-0b01-4c06-9484-2a7c4af0aa05`. La página principal pasó a `agroconecta-click-9ef396b-0a372586` con el 100 % del tráfico: https://agroconecta-2026.web.app

El seguimiento de esta entrada queda en local. T-054 y T-056 siguen abiertas.

## 2026-11-23 · T-058 · Publicación en Render Free y Supabase Free

La demo está en https://agroconecta-r69f.onrender.com/. Se importaron 7 cuentas, 4 perfiles, 10 productos, 4 pedidos y 1 mensaje, entre otros registros. Se conservaron las contraseñas y se requiere iniciar sesión en el origen nuevo. Google Cloud confirmó la facturación desactivada. El usuario eligió publicar ahora y recuperar después los 36 archivos de imagen que Cloud Storage no permite descargar con la facturación desactivada.

La raíz y `/health` respondieron 200 por HTTPS. La API confirmó Supabase, cuatro categorías y compras habilitadas. Una cuenta temporal comprobó registro, inicio y cierre de sesión, cookie segura y carrito. Se retiraron los tres registros de ese ensayo. La CI 45307144657 terminó con éxito. El endpoint de recuperación respondió 503 sin la clave de Brevo. T-059 conserva la recuperación de los archivos y T-060 el correo.

## 2026-11-23 · T-059 · Imágenes originales recuperadas

Con la facturación temporal habilitada por el usuario, se descargaron 36 archivos de Google Cloud y se compararon sus huellas con las del bucket anterior. Tras crear el respaldo local se desvinculó la facturación y se confirmó que volvió a quedar desactivada.

Se restauraron los 36 archivos en el bucket privado de Supabase y se verificaron por SHA-256. La API pública de Render devolvió 20 variantes con el mismo contenido, y un archivo privado respondió 404 al solicitarlo sin sesión.

## 2026-11-27 · main al día y plan de mejora visual

`main` estaba en `25d9fa4` (4-nov), 34 commits por detrás de lo publicado. Se adelantó con fast-forward a `299e697` (= `origin/codex/render-supabase` = `codex/insignia-productor-verificado`). Los worktrees de `.local/` no tenían cambios pendientes. README, docs/firebase.md, docs/actualizar-con-doble-clic.md, docs/render-supabase.md y PROJECT.md apuntan ya a Render; Firebase queda como histórico.

Revisión de la demo en Render (público a 375/1440 px y paneles de administrador, productor y cliente con sesión iniciada por el usuario): 17 errores graves recogidos en docs/prompts/mejora-visual-premium.md, con 14 prompts ordenados. No se cambió código de la aplicación. Pendiente: push de `main`, cambiar la rama del servicio en Render y la revisión visual del usuario.

## 2026-11-28 · Mejora visual premium · Prompt 0

Antes de trabajar, `main`, `origin/main` y el remoto coincidían en `c3c9cab`. `git pull --ff-only` confirmó que la rama estaba al día y `299e697` es ancestro. Los tres worktrees auxiliares estaban limpios. Los TXT de claves están ignorados por el repositorio y fuera del índice. La raíz real ya tenía cambios en `next-env.d.ts`, el prompt y evidencia de auditoría sin seguimiento. Se actualizó el enlace histórico a la demo vigente de Render. La auditoría local y las comprobaciones están en el [informe del 28 de noviembre](../docs/qa/2026-11-28/informe.md).

## 2026-11-28 · Mejora visual premium · Prompt 1

Se adoptaron fuentes autoalojadas, colores semánticos, formato DOP y un selector compartido de una fila. Se comprobó el paso de 1 a 2 en la ficha, el cambio del subtotal en el carrito y el retorno del foco desde «Dar de baja» en el navegador integrado. Los botones móviles de compra, alta y perfil volvieron al flujo del documento para evitar que oculten controles. El ensayo de Edge pasó 62 comprobaciones y 16 auditorías axe. El informe enlaza las capturas y deja los defectos propios de otros bloques en sus tareas correspondientes. La referencia del Prompt 2 continúa con la navegación por rol.

## 2026-11-28 · Mejora visual premium · Prompt 2

La cabecera anterior de 249–305 px a 375 px según el rol pasó a 69 px. Se observaron las cuatro sesiones en el navegador integrado. Las preferencias de texto y movimiento se mantuvieron al recargar, la campana abrió la confirmación de finca y Escape devolvió el foco desde los paneles. Se distinguió el acceso privado a productos del catálogo en el menú. Compilación, tipos, lint, pixel art e integración Edge sobre un emulador limpio salieron 0. El [informe](../docs/qa/2026-11-28/informe.md#prompt-2--cabecera-navegación-y-pie) enlaza 102 capturas comparables y la prueba con sesión demorada.

## 2026-11-28 · Mejora visual premium · Prompt 3

Inicio reúne búsqueda con provincia, categorías, carrusel de productos, fincas verificadas y guía de compra. A 375 × 667 px el buscador y los dos CTA quedaron dentro de la primera pantalla. En el navegador integrado se verificaron el filtro La Vega, la vuelta desde un producto retirado, el avance del carrusel, la navegación con Tab y el acceso al registro productor. Las verificaciones de tipos, lint, compilación, pixel art e integración Edge salieron 0. El [informe](../docs/qa/2026-11-28/informe.md#prompt-3--inicio-búsqueda-y-mercado) enlaza 24 capturas comparables y las pruebas de reintento y foto fallida. Sigue Prompt 4.

## 2026-11-28 · Mejora visual premium · Prompt 4

El catálogo conserva los filtros y la página en la URL. Las tarjetas ofrecen Agregar y Guardar. El navegador integrado confirmó la página 2 con 13 productos ficticios, el panel de filtros al 200 % y el aumento del subtotal del plátano a RD$3,000.00 al agregar la segunda unidad. Los recursos públicos de Sandía orgánica y YAUTIA devolvieron 200. Edge probó las sustituciones al simular errores en las variantes. La integración pasó 62 comprobaciones. El [informe](../docs/qa/2026-11-28/informe.md#prompt-4--catálogo-y-tarjetas) enlaza 36 capturas y los registros. Sigue Prompt 5.

## 2026-11-28 · Mejora visual premium · Prompt 5

Se rediseñaron la galería, compra, finca y reseñas. En el navegador integrado distinguí cero de fracción y toqué «Comprar ahora» a 375 px con texto al 200 %. La compra abrió para dos plátanos y RD$3,000.00. Al usar «Agregar al carrito», el grupo de aguacates conservó sus dos unidades. El sondeo de Edge observó diez cambios de existencias en un máximo de 2,008 ms en la ficha. Tipos, lint, build, contratos, sondeo, pixel art e integración pasaron. El [informe](../docs/qa/2026-11-28/informe.md#prompt-5--ficha-de-producto) enlaza 24 capturas comparables y las pruebas de galería, reseñas y actualización. Sigue Prompt 6.

## 2026-11-28 · Pausa y traspaso de la mejora premium

El usuario pidió cerrar por el límite de uso. `main` queda en `dd28193`, con seis commits locales que cubren los prompts 0–5. En el Prompt 6 se abrió el directorio como visitante a 375 px, se entró a Finca Los Cocos y se guardaron 15 capturas en Edge. La implementación del bloque 6 sigue pendiente. Se exportaron el emulador y las imágenes ficticias para reproducir los mismos estados. Los cambios previos del usuario se conservaron. [Traspaso, arranque y prompt para continuar](../docs/qa/2026-11-28/reanudar.md)

## 2026-11-28 · Mejora visual premium · Prompt 6

Se implementaron el directorio filtrable y los perfiles públicos con portada, pestañas y contacto. Edge confirmó la vuelta a Los Cocos tras retirar y luego reponer el aguacate de ensayo. El navegador integrado confirmó los filtros, el teclado en las pestañas y el regreso desde una ficha inexistente a 375 px. La matriz de 25 combinaciones de ruta y ancho y las suites de persistencia pasaron. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-6--directorio-y-perfil-de-fincas)

## 2026-11-28 · Mejora visual premium · Prompt 7

El carrito guarda la cantidad al escribir y espera la última edición al revisar. Edge y el navegador integrado comprobaron que 2 × RD$1,500.00 da RD$3,000.00 antes de revisar y en Entrega. La segunda finca conservó su importe. Edge verificó guardado lento, respuesta perdida, reintento, pedido único y el total recibido por el productor. B7 pasó 62 comprobaciones y Firestore verificó la liberación de inventario al vencer la reserva. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-7--carrito-y-confirmación-de-compra)

## 2026-11-28 · Mejora visual premium · Prompt 8

El panel del productor tiene navegación lateral, gráfico de ventas, existencias editables y línea de tiempo de pedidos. El modo demostración sigue activo. Edge y el navegador integrado confirmaron el guardado de existencias y tarifas después de recargar y llevaron un pedido de RD$3,000.00 hasta Entregado. La integración de Edge pasó 62 comprobaciones y las suites de persistencia pasaron 22 pruebas en cada proveedor. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-8--panel-del-productor)

## 2026-11-28 · Mejora visual premium · Prompt 9

Administración reúne Productores, Productos y Usuarios con contadores y filtros. Edge y el navegador integrado confirmaron que Escape devuelve el foco y conserva la página, que la ocultación exige y guarda el motivo, y que una notificación de alta abre la ficha de revisión correspondiente. B7 pasó 62 comprobaciones en Edge. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-9--panel-de-administración)

## 2026-11-28 · Mejora visual premium · Prompt 10

El panel del cliente muestra contadores y permite volver a Guardados tras iniciar sesión. Edge y el navegador integrado confirmaron el corazón activo, los pedidos entregados y cancelados en Historial, la publicación y persistencia de reseñas y el marcado de notificaciones en dos páginas. B7 pasó 62 comprobaciones en Edge. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-10--panel-del-cliente)

## 2026-11-28 · Mejora visual premium · Prompt 11

El alta guía por Rol, Datos, Finca para productores y Listo. El inicio de sesión conserva el retorno a Guardados y la recuperación comprueba la vigencia antes de mostrar el formulario. Edge y el navegador integrado verificaron ambos roles, el regreso a Guardados y el estado de enlaces inválidos. B7 pasó 62 comprobaciones y las suites de los tres proveedores de persistencia pasaron. [Informe y capturas](../docs/qa/2026-11-28/informe.md#prompt-11--registro-inicio-de-sesión-y-recuperación)

## 2026-11-29 · Mejora visual premium · Prompt 12

Edge y el navegador integrado verificaron los esqueletos, el aviso de arranque lento y el reintento después de cortar la conexión. Lighthouse móvil dio 88 en inicio y 85 en catálogo. El CLS del catálogo bajó de 0,1163 a 0,0012. B7 pasó 62 comprobaciones y se exportó el Firestore local de prueba antes de apagar. [Informe y resultados](../docs/qa/2026-11-28/informe.md#prompt-12--microinteracciones-rendimiento-y-estados-globales)

## 2026-11-29 · Mejora visual premium · Prompt 13

El script recorrió 36 rutas en 48 escenarios y guardó 240 capturas en Edge, incluidas 48 con texto al 200 %. Se corrigieron palabras y cifras partidas, objetivos táctiles y la jerarquía de encabezados. Axe no detectó infracciones en las 48 auditorías finales. El navegador integrado verificó navegación de finca, retorno del foco y el registro ampliado. B7 pasó 62 comprobaciones. [Informe y matriz](../docs/qa/2026-11-29/informe.md)

## 2026-11-29 · Aprobación visual de la mejora premium

El usuario confirmó que revisó el diseño final y aprobó el resultado. Se registró su visto bueno visual en los bloques P-01 a P-13. La vista local confirmó que el modo demostración sigue activo. [Aprobación visual](../docs/qa/2026-11-29/informe.md#aprobación-visual)
