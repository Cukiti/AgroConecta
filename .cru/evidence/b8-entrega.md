# B8: candidato técnico disponible, DoD pendiente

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
