# Entrega técnica del Sprint 1: B8 en curso

## Estado de la entrega

La demo pública sirve el commit `51d0d18` desde Cloud Run `agroconecta-click-51d0d18-384931c3`, con Hosting `40385c0081544ffc`. Incluye Valle al amanecer y las compras con pago simulado. El PR #1 sigue como borrador hacia `develop`. Su commit `9268d82` contiene correcciones de los lanzadores y tiene CI aprobada. [Demo pública](https://agroconecta-2026.web.app/) · [CI de la revisión publicada](https://github.com/Cukiti/AgroConecta/actions/runs/42108012889) · [PR #1](https://github.com/Cukiti/AgroConecta/pull/1)

El 5 de noviembre se comprobó por HTTPS que la portada principal sin parámetros devuelve 200 con `private, no-store`. La API confirma que compras está habilitado y que el carrito exige sesión. El directorio devolvió cero productores públicos durante esta comprobación. [Evidencia B8](../.cru/evidence/b8-entrega.md)

Para la revisión visual de la portada nueva, consultar T-033 y T-034 en local. T-033 adapta la acción a la sesión. T-034 añade la cuadrícula de productores debajo del valle. La captura de escritorio se hizo con perfiles de ensayo. [Especificación del inicio](../.cru/specs/inicio-productores.md)

La entrega técnica del Sprint 1 ya no espera la revisión de otro integrante ni la aceptación de un Product Owner. Desde el 2026-11-10 el prototipo sigue en solitario. La tabla de DoD de abajo conserva los requisitos originales como historia; no bloquea el desarrollo.

## Historial del candidato y la vista previa

- Repositorio privado: [Cukiti/AgroConecta](https://github.com/Cukiti/AgroConecta).
- PR borrador hacia `develop`: [PR #1](https://github.com/Cukiti/AgroConecta/pull/1).
- Candidato anterior: `a0abc9ca2e8c56cd960c78c3a7e7c0f0fa099887`, rama `feature/entrega-sprint-1`. Incluye árbol V3/kit, controles y corrección de navegación administrativa. Las revisiones visual `8d9697c` e inicial `d1c7b20` también forman parte del historial.
- Vista de revisión desplegada y verificada por HTTPS:
  [b8-review](https://agroconecta-2026--b8-review-rlfg6i2f.web.app).
  Código de aplicación `a0abc9c`, revisión `agroconecta-b8-review-00003-xld`.
- Imagen comprobada: `sha256:13d8218066daa9125a9a826d069fe7b3cb622ca10f130926053b1f1956c99830`.
- [CI de la corrección administrativa aprobada](https://github.com/Cukiti/AgroConecta/actions/runs/42031021866), más push 42031013004. Regresión de revisión tras cambiar sección, filtro/Enter y Atrás/Adelante incluida.
- [CI Linux visual aprobada](https://github.com/Cukiti/AgroConecta/actions/runs/42024661496), más push 42024654439; tipos/lint, regresiones, Firestore, build y Chromium integrado de 8d9697c.
- [CI Linux del candidato aprobada](https://github.com/Cukiti/AgroConecta/actions/runs/41915024272): tipos/lint, regresiones, emulador Firestore, build y recorrido Chromium.
- [CI de configuración final e9295e2 aprobada](https://github.com/Cukiti/AgroConecta/actions/runs/42015564548), comprobada el 5 de noviembre de 2026. La aplicación desplegada conserva el código y digest anteriores; la anotación posterior solo registra evidencia.
- Canal actualizado hasta el **12 de noviembre de 2026, 09:02** (Santo Domingo), Hosting `d57c95a71f36a5ac` fijado a la revisión nueva.
- Canal temporal de siete días. La revisión usa Firestore/Storage del proyecto
  existente: **no es una copia aislada de datos**. Sus operaciones autenticadas
  pueden cambiar los mismos registros; usar datos de ensayo controlados.

El candidato se despliega en el servicio temporal `agroconecta-b8-review`,
separado de `agroconecta`. Firebase no permite fijar un preview sobre el servicio
vivo mientras su reescritura permanece sin fijar; se detuvo ese primer intento y
se retiró su etiqueta temporal, sin mover el 100 % de tráfico de la revisión viva
`agroconecta-00002-vsb`. `firebase.preview.json` fija la revisión del servicio nuevo
con `pinTag`. Cada servicio tiene mínimo cero y máximo una instancia; el límite
combinado puede ser dos y la alerta de presupuesto sigue siendo un aviso.

El preview referencia las mismas versiones de secretos SMTP/CSRF, sin copiarlas.
La actualización visual pasó el smoke HTTPS con limpieza de datos sintéticos y revisión Edge de recursos, foco, anchuras 360/768/1280 y movimiento reducido. Los PNG y atlas coincidieron por SHA256 con el código. En ese momento, producción servía `agroconecta-00002-vsb` con Hosting `704f4e919215e67b`. El usuario aceptó el árbol V3. Siguen pendientes la revisión del layout y kit integrados, el contraste manual y la DoD. Evidencia en `.cru/evidence/b8-pixel-preview.json` y `b8-entrega.md`.
Al expirar el canal de Hosting, el servicio Cloud Run no se elimina automáticamente;
su retirada después de la revisión es una operación explícita y no borra Firestore.
`scripts/deploy-preview.ps1` recibe imagen y URL exactas. Para publicar en vivo se
requiere una revisión con WEB_ORIGIN canónico y promoción explícita de tráfico;
`scripts/deploy.ps1` es ese camino y no se ejecuta por cerrar esta preparación.
[Documentación Firebase sobre pinTag](https://firebase.google.com/docs/hosting/cloud-run)
y [canales de revisión](https://firebase.google.com/docs/hosting/test-preview-deploy).

## Alcance entregable

T-023 corrigió la apertura de Revisar al alternar Usuarios y Productores y al filtrar. Se comprobó el acceso anónimo por HTTPS y el recorrido autenticado en cuatro motores con Firestore de demo y SMTP en memoria. En T-024 el usuario eligió Valle al amanecer y se integró en la portada. Véanse `specs/fondos-y-vida-visual.md` y `evidence/t023-navegacion.md` en `.cru`.

HU-01 a HU-09 implementadas en código según las decisiones de Sprint 1; la
aceptación de historias requiere sus criterios y DoD, no solo esta frase.
HU-21 sigue parcial: productores/usuarios/ocultación incluidos; pedidos y reseñas
aplazados para el panel de administración. El prototipo posterior al alcance original del sprint incorpora carrito, pago simulado y pedidos de retiro.
Precios DOP y cantidades exactas; productores pendientes preparan catálogo privado.
SMTP Brevo y administrador inicial ya verificados en T-014. Credenciales y datos
personales no se incluyen en capturas o evidencias de revisión nuevas.

## Definition of Done: evidencia y responsables

La sección 2 del Word asigna a Joenny Soriano (JS) Scrum Master, configuración,
administración, GitHub y despliegue. El renglón del Product Owner dice «Por
confirmar»; el anexo A también pide confirmar los roles. No se reasignan esas
funciones. La sección 8 exige revisión de otro integrante, sin nombrar revisor.

| DoD                                    | Evidencia disponible                                                      | Lo que impide marcarla completa                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 01: criterios y PO                     | Matriz de 69 criterios en `.cru/evidence/b7-matriz.md`                    | PO por confirmar y aceptación pendiente; criterios visuales/externos pendientes y HU-21 parcial    |
| 02: revisión ajena y merge a develop   | PR #1 borrador, rama develop creada desde main existente                  | Revisión por otro integrante y fusión todavía no realizadas                                        |
| 03: móvil/escritorio y dos navegadores | B7: Edge/Chrome, Firefox/WebKit Playwright, 360/768/1280 CSS px           | Revisión visual propia del usuario, dispositivos reales y capturas; no se equipara WebKit a Safari |
| 04: servidor valida permisos           | HTTP/SQL históricos, Firestore y recorridos B7 reales aislados            | Sin bloqueo técnico conocido en los flujos probados; no sustituye la aceptación de historias       |
| 05: regresiones                        | Suites locales y CI Linux de d1c7b20 aprobadas, incluido Chromium         | Configuración posterior validada por despliegue y smoke reales; CI adicional consultable en la PR  |
| 06: pruebas y documentación            | Hosting vivo conservado, documentos y preview fijado verificado por HTTPS | Evidencia técnica disponible en b8-entrega; aceptación humana global sigue pendiente               |

La DoD del Sprint **no está cerrada**. Ocho resultados incompletos de contraste,
Safari/versiones adicionales, usabilidad representativa, perfil 4G/carga, medición
mensual y entrega duradera de correo conservan sus límites en la matriz B7.

Actualización de contraste del inicio visual: el diagnóstico T-020 produjo cuatro incompletos (uno por motor) sobre el mismo punto decorativo aria-hidden. La revisión técnica de lectura en los cuatro motores confirma ese carácter ornamental y ratios de textos >=4,70:1, foco 4,21:1 y hover correcto. Se resuelve ese caso concreto, sin borrar la evidencia histórica B7, certificar todo el sitio o sustituir aceptación visual. Véanse `.cru/evidence/b8-contraste.md` y JSON; el script de comprobación no modifica cuentas o datos.

## Operación y vuelta a la versión anterior

- Identificar una entrega por commit de código, digest de imagen y revisión Cloud
  Run; registrar esos tres datos junto al resultado de CI y pruebas HTTPS.
- La revisión viva comprobada el 5 de noviembre es `agroconecta-click-51d0d18-384931c3`. El lanzador registra la revisión y el tráfico anteriores en `previous.json` antes de actualizar.
- El despliegue de preview no ejecuta migraciones, importaciones ni cambios de
  reglas. Un rollback de código no revierte los datos compartidos que se hayan
  editado desde la vista de revisión.
- Secretos CSRF/SMTP y permisos se conservan. No ejecutar de nuevo los diagnósticos
  de bootstrap deshabilitados ni restablecer la contraseña del administrador como
  parte de una entrega rutinaria.
- Firestore tiene protección de borrado; no se presenta esa protección como un
  backup. Política de copias y ensayo de restauración siguen pendientes para una
  entrega con garantías operativas; no se habilitan servicios recurrentes nuevos
  por inferirlos de esta revisión.
- La alerta USD 10/mes no limita cargos. Cada servicio tiene límite de una instancia; la revisión agrega un servicio temporal que puede generar cargos. No se contrató un plan nuevo.

## Investigación inicial de pagos para Sprint 2

La fuente conserva a DS como responsable documental; estas son notas técnicas del
agente para su revisión, no selección comercial o trabajo comunicado por DS.

| Opción                  | Evidencia oficial                                                                                                                                                            | Pendiente de confirmar antes de elegir                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| AZUL, página de pagos   | El proveedor describe redirección a su página para capturar tarjeta y entorno de pruebas: [documentación AZUL](https://dev.azul.com.do/Pages/developer/pages/lib/index.aspx) | Afiliación, DOP/liquidación del comercio, costes vigentes, credenciales sandbox, verificación de respuestas, reversos y conciliación       |
| CardNET, enlace de pago | El proveedor ofrece enlaces de pago y personalización: [CardNET](https://www.cardnet.com.do/soluciones/online/enlace-de-pago)                                                | Encaje con pedido automático/API/notificaciones, sandbox, DOP/liquidación, afiliación y cotización del comercio                            |
| PayPal                  | DOP no figura en la lista oficial de monedas: [PayPal Developer](https://developer.paypal.com/api/codes/currency/)                                                           | Compatibilidad con el requisito DOP, disponibilidad y liquidación para la cuenta dominicana; no aplicar tarifas de EE. UU. a este proyecto |

Hipótesis técnica para evaluar: página alojada por el proveedor para evitar que
AgroConecta capture tarjetas. No se solicitan cuentas, contratos, credenciales de
pago ni datos de tarjeta; no se integra ningún pago en Sprint 1. La elección debe
resolver la moneda y el ciclo completo de pedido/confirmación antes de implementar.
