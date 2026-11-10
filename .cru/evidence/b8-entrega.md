# B8: candidato técnico disponible, DoD pendiente

## Portada principal · 2026-11-09

Commit `cf0d8a2a350e36e5f85a21c0a5b108d0253405a9`. CI push [42121385982](https://github.com/Cukiti/AgroConecta/actions/runs/42121385982) SUCCESS. Cloud Build `565e5585-29d4-4c4b-b21f-f91da97f3224` SUCCESS. Revisión `agroconecta-click-cf0d8a2-982c94d0` al 100 %. Imagen `us-east1-docker.pkg.dev/agroconecta-2026/agroconecta/app@sha256:740a6a4d5c1de74cd1377a6bfdffeb39c2e638c4e39c3de48d3b205db3ab7fc2`.

https://agroconecta-2026.web.app/ devolvió 200 y `private, no-store`. Invitado: «Ya tengo cuenta». Sección «Conoce a quienes cultivan» visible; `/api/v1/producers?page=1&pageSize=4` devolvió total 0 y la portada mostró el estado vacío. `/api/v1/shopping` devolvió `enabled: true`. `scripts/publicar-principal.ps1` salió 0. El usuario aceptó esta portada el 2026-11-09. T-016 permanece abierta: faltan la revisión de otro integrante, el merge y la aceptación del PO.

El resto del archivo conserva entregas anteriores.

## Corrección administrativa vigente · 2026-11-05

Código a0abc9ca2e8c56cd960c78c3a7e7c0f0fa099887, CI PR 42031021866/push 42031013004 SUCCESS y Cloud Build e4161297-ff8f-448b-8185-29780be893b6 SUCCESS. Imagen 13d8218066daa9125a9a826d069fe7b3cb622ca10f130926053b1f1956c99830, revisión preview agroconecta-b8-review-00003-xld, Hosting d57c95a71f36a5ac; caducidad 2026-11-12 09:02:40 -04. La PR sigue borrador.

T-023 reproduce y corrige la revisión que no reabría al cambiar secciones; también filtro/reapertura por teclado e historial. 108 checks/32 axe y cuatro motores locales aprobados; CI Linux nueva aprobada. HTTPS de lectura confirma bundle actualizado, salud y protección de rutas; sin usar credenciales de administrador real o crear datos en el proyecto. Referencias secretas, live 100 % agroconecta-00002-vsb y Hosting 704f4e919215e67b conservados. Ver t023-navegacion.md, t023-integracion.json y t023-preview.json.

T-022 entrega tres imágenes conceptuales; el usuario eligió A jardín en márgenes. Fondo no aplicado en este candidato: integración/optimización T-024 posterior. Originales y prompts preservados en design/backgrounds, excluidos de la imagen de despliegue. Resto de este archivo es historia de entregas previas; no se elimina evidencia o se infiere aceptación humana de B8.

## Actualización visual vigente · 2026-11-05

- Código `8d9697cad1f5531943a743f5a3cf17bc0537d6bf`, misma PR #1 abierta en borrador hacia develop. Árbol V3 aceptado por el usuario, kit/controles integrados T-020 y fuentes Aseprite preservadas en el repositorio privado. No se infiere aceptación del layout o DoD.
- CI PR [42024661496](https://github.com/Cukiti/AgroConecta/actions/runs/42024661496) y push 42024654439 SUCCESS: tipos/lint, suites de regresión, Firestore emulado, build y Chromium integrado. La evidencia local T-020 de cuatro motores se conserva.
- Cloud Build e6b32bed-4f87-44ce-861a-6ff5934c87fc SUCCESS. Imagen b8-pixel-8d9697c, digest `sha256:205e8aabff6653ae041880302999c315c2fdf6b4d83bc7cee70e08bd38f1dda3`.
- Canal b8-review en la misma URL, Hosting `f32d4970f4f42578`, tag `fh-f32d4970f4f42578`, servicio agroconecta-b8-review, revisión `agroconecta-b8-review-00002-hb7`; vence 2026-11-12 08:15:37 -04:00. No se ejecutó el script de publicación viva.
- Inspección de inputs Cloud Build: 116 PNG de runtime incluidos; design/referencias, .cru, Word y .env excluidos. Primer conteo en Windows usó separador slash y dio cero; normalización de backslash resolvió la comprobación sin cambiar archivos enviados.
- Smoke `AGRO_CLOUD_ORIGIN=<b8-review> node scripts/test-cloud.mjs` salida 0, incluido finally de limpieza: HTTPS/SSR/Firestore real, sesión Secure reenviada, CSRF, media privada, producto/stock y logout. Solo ensayo propio; documentos/imágenes sintéticos retirados, sin correo o cambio de credenciales reales.
- Edge HTTPS de lectura: recursos de árbol/atlas/iconos coinciden por SHA256, clase hero-garden solo en preview, foco carga atlas, 360/768/1280 sin overflow y tamaño de árbol correcto, reducido sin animación y cero errores JS. Un primer ensayo consultó currentSrc inmediatamente después de resize; se corrigió a esperar la selección/carga asíncrona y pasó, sin cambiar aplicación. Registro `b8-pixel-preview.json` y captura pública `b8-pixel-preview.png`.
- Metadatos antes/después comparados: referencias de secretos idénticas en ambos servicios; live 100 % en agroconecta-00002-vsb y Hosting `704f4e919215e67b` intacto. Snapshots de referencias/tráfico en .local/b8-pixel, ignorados y sin valores de secretos. El aviso de sincronización Firebase Auth se conserva: las sesiones propias sí pasaron el smoke; no se activa otro sistema de identidad para ocultar el aviso.
- Datos/Storage son compartidos, y la expiración del canal no elimina el servicio temporal. Sin otro servicio, plan, cuenta, merge, revisión ajena o aceptación PO. T-016 continúa [~]. Las anotaciones documentales posteriores no cambian el código/imagen validados en 8d9697c.

El resto del archivo conserva la entrega previa como historia; las referencias de imagen/revisión de esta sección son las vigentes.

Fecha: 2026-11-04, America/Santo_Domingo. Sin revisión visual del agente.

- PR borrador [#1 hacia develop](https://github.com/Cukiti/AgroConecta/pull/1).
  Rama develop creada desde el main existente, sin fusión o cambio de main.
- Código de aplicación `d1c7b2081c3d33244e9b98738532921b45e08a2c`.
  CI de [PR 41915024272](https://github.com/Cukiti/AgroConecta/actions/runs/41915024272)
  y de push 41914891174: SUCCESS. Linux: npm ci, generate, tipos/lint, npm test,
  test:firestore, build, instalación de Chromium y test:integration aprobados.
  La configuración posterior del canal se probó mediante el despliegue real.
- Cloud Build `7863dc2e-77d9-4a60-b133-9191dead1c2b`: SUCCESS.
  Imagen b8-d1c7b20, digest
  `sha256:67d4605e336881f627f8b723fb88c79f34ac05376b646d6f3ca401bfbd2d1737`.
- [Preview](https://agroconecta-2026--b8-review-rlfg6i2f.web.app), canal b8-review,
  Hosting versión `1f6a8f25169aa79e`, vence 2026-11-11 17:27:56 -04:00.
  Reescritura fijada al tag `fh-1f6a8f25169aa79e` del servicio separado
  `agroconecta-b8-review`, revisión `agroconecta-b8-review-00001-w25`.
- Smoke real `AGRO_CLOUD_ORIGIN=<preview> node scripts/test-cloud.mjs`, salida 0:
  rutas SSR, health Firestore, catálogo, registro/login, cookie Secure HttpOnly
  reenviada, CSRF, subida/lectura privada Cloud Storage, producto privado, stock
  cero y logout. Solo datos sintéticos propios; seis documentos/dos objetos
  retirados al terminar, catálogo y administrador conservados. No se pidió un
  reset o se enviaron correos al administrador real en este ensayo.
- Fetch HTML confirma main con tabindex -1 y enlace de salto con tabindex 0 en
  preview; la URL viva sigue con su HTML anterior. Probes identificados en logs:
  preview responde 200 desde agroconecta-b8-review-00001-w25 y live desde
  agroconecta-00002-vsb. No se deduce versión solo por un health 200.
- Comparación de metadatos: tráfico vivo 100 % en agroconecta-00002-vsb;
  referencias Secret Manager idénticas antes/después y en preview. Hosting live
  conserva la versión `704f4e919215e67b` y su fecha de publicación anterior.

## Incidencia y corrección de la estrategia de preview

El primer intento creó agroconecta-00003-qey sin tráfico y con etiqueta de ensayo;
Firebase rechazó el canal porque el rewrite live del mismo servicio no estaba
fijado. No se reintentó ese cambio ni se fijó live a la revisión de preview. Se
retiró únicamente la etiqueta de ensayo y se desplegó el mismo digest en un
servicio de revisión separado. La revisión 00003 queda sin tráfico y no se confunde
con la entrega viva. El script se detuvo correctamente ante el rechazo.

El aviso de Firebase CLI sobre sincronización de Firebase Auth no se presenta como
aprobado ni se configura otro sistema de identidad para ocultarlo: la aplicación
usa sesiones propias. El smoke real confirmó su funcionamiento en el canal.

El servicio de review tiene mínimo 0/máximo 1; el servicio vivo conserva máximo 1.
Puede haber dos instancias entre ambos, con costes conforme a Blaze/alerta USD 10.
El canal caduca, pero el servicio no se borra solo. Datos y secretos son compartidos;
no se afirma aislamiento de base de datos. No hay política de backup/restauración
probada, disponibilidad mensual o SLA nuevo acreditados por crear el canal.

## Pendiente para cerrar B8

- La sección 2 del Word asigna JS/Joenny Soriano a Scrum Master/GitHub/despliegue;
  Product Owner figura «Por confirmar». La sección 8 exige otro integrante como
  revisor sin nombrarlo. El usuario remitió al documento; se releyó el OOXML y se
  conservaron sus asignaciones, sin inventar PO o aprobación.
- PR continúa en borrador: no hay revisión ajena, merge a develop ni aceptación PO.
- Revisión visual/dispositivos reales y brechas B7 (ocho incompletos de contraste,
  Safari/versiones, 4G/carga/usabilidad) siguen pendientes. HU-21 continúa parcial.
- T-016 permanece en curso. La entrega técnica no equivale a DoD/Sprint terminados.

Véase [documento de entrega](../../docs/entrega-sprint-1.md) para operación,
responsables y fuentes oficiales de la investigación inicial de pagos de Sprint 2.

## Continuación verificada · 2026-11-05

- Configuración corregida y documentación publicadas en `e9295e2b3ca83aa133bbcc353431692799724fb1`.
- [CI de la PR para e9295e2](https://github.com/Cukiti/AgroConecta/actions/runs/42015564548): SUCCESS; tipos, lint, regresiones, Firestore, build y Chromium integrado aprobados.
- Parser PowerShell de ambos scripts y `git diff --check` correctos. Consulta HTTPS de `/iniciar-sesion`: 200 y enlace de salto con tabindex 0. Una consulta inicial a `/login` dio 404: esa ruta no existe y no se contó como prueba aprobada.
- Consulta de tráfico confirma nuevamente producción al 100 % en `agroconecta-00002-vsb`. La PR #1 conserva estado borrador, abierta hacia develop, sin fusión.
- Esta anotación posterior solo añade evidencia documental; no cambia la aplicación, el digest desplegado ni la configuración validada en e9295e2.

## 2026-11-05 · T-016 · Portada pública y caché de Hosting

- PR #1 abierto como borrador hacia develop, head c8e9c82 con solo seguimiento sobre el código 6800fbe. CI de push 42068450093 verificada como success para 6800fbe. Cloud Run: agroconecta-00005-nwc con 100 % del tráfico y digest sha256:61b1ce481e14d5de7d4a583b46f9a71ff0c6d644a152885b4d21e6ecf1d242cb.
- Reproducción de lectura: GET https://agroconecta-2026.web.app/ devuelve 200 y s-maxage=31536000, con título correcto pero sin valley-landscape. La misma ruta con parámetro nuevo y la URL directa de Cloud Run devuelven 200 con valley-landscape. WebP escritorio y móvil, 200 con 73.120 y 27.178 bytes. El smoke previo con parámetro no probaba el enlace canónico.
- Corrección local: serve-production.cjs establece private, no-store solo para la raíz. El lanzador comprueba la URL principal sin parámetros y exige no-store. La simulación de caché antigua no reporta éxito ni abre el navegador. scripts/test-delivery.ps1 en Windows PowerShell 5.1, salida 0, 49 comprobaciones. Evidencia t027-delivery.json.
- Queda: publicar la corrección mediante el flujo GitHub y página principal y comprobar la URL canónica real. T-016 sigue en curso por esta verificación y la revisión/aceptación humanas.
- Integración local recompilada con Edge, Firestore emulado y SMTP en memoria: npm run test:integration, salida 0. La portada pasó la aserción Cache-Control private, no-store y terminó el recorrido. El primer ensayo con build reutilizado había pasado la portada pero falló en registro. Informe de la repetición en .local/t016-integracion.json.

## 2026-11-05 · T-016 · Estado público y revisión

- Producción: Cloud Run agroconecta-click-51d0d18-384931c3 con 100 % del tráfico e imagen sha256:4161b413eb3268b2b832f7986e047ac05c100d33c46576b9dd9621efd68d6d25. Firebase Hosting 40385c0081544ffc.
- GET HTTPS sin parámetros a https://agroconecta-2026.web.app/ devolvió 200, Cache-Control private, no-store y el marcado de Valle al amanecer. GET /api/v1/shopping devolvió 200 y enabled: true. GET /api/v1/customer/cart sin sesión devolvió 401 UNAUTHENTICATED. GET /api/v1/producers?page=1&pageSize=4 devolvió 200 y total: 0.
- El canal b8-review respondió por HTTPS con el fondo Valle al amanecer y Hosting 5b6650754d609e78. El PR #1 sigue en borrador hacia develop con head 9268d829d24b33e096fe90398af32b3109ac53ea, sin revisiones registradas. Las ejecuciones 42110361412 y 42110377554 pasaron para ese commit.
- T-033 y T-034 siguen en local. La verificación pública fue de lectura. Sigue pendiente la revisión visual, la revisión de código de otro integrante, el merge a develop y la aceptación de la DoD.
