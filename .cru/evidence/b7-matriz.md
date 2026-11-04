# B7: matriz de los 69 criterios

Esta matriz conserva la fuente de la sección 12 de specs/sprint-1.md. Describe evidencia parcial; ninguna fila constituye aceptación de la HU ni del PO. La evidencia histórica no se presenta como una nueva ejecución. E-B7 es el recorrido integrado, I es integración previa y V es revisión visual del usuario pendiente.

## Ejecución final de B7

`npm run test:integration` terminó con salida 0: cuatro escenarios reales y su
contenedor (Node reporta cinco). Windows 10.0.26200 x64, loopback sin limitación de
red, Firestore emulado y SMTP local RAM. No se interceptó API ni se accedió a
producción. Datos, sesiones, imágenes y credenciales de ensayo aislados.

| Navegador o motor | Versión observada | Recorrido integrado |
| --- | --- | --- |
| Edge instalado | 156.0.4314.58 | Aprobado |
| Chrome instalado | 156.0.8078.80 | Aprobado |
| Firefox Playwright | 157.0 | Aprobado; build de prueba |
| WebKit Playwright Windows | 27.2 | Aprobado; no es Safari |

Informe de máquina: [b7-integracion.json](b7-integracion.json), 84 comprobaciones
registradas, de ellas 72 de anchura: seis pantallas × tres resoluciones × cuatro
motores. Las resoluciones son 360/768/1280 × 900 CSS px, con contexto de escritorio;
no se simulan dispositivos físicos. Axe 4.14.0, 28 análisis WCAG 2 A/AA y 2.1 A/AA,
cero infracciones detectadas. Ocho resultados `incomplete` de contraste en registro
y errores de acceso (uno por pantalla/motor) siguen pendientes de revisión humana;
no equivalen a contraste aprobado ni a conformidad WCAG. No hay capturas o
valoración visual del agente.

Correcciones reproducidas antes del arreglo y verificadas después:

- Categoría del producto vaciada al reemplazar opciones asíncronas: selección ahora
  controlada, también al recargar; cambiar stock conserva la categoría y el segundo
  editor explica el conflicto sin perder sus valores.
- Salto de contenido sin foco: `main` recibe foco con `tabIndex=-1`. El enlace usa
  `tabIndex=0` explícito para que también entre en el recorrido de Tab de WebKit
  Windows; Tab/Enter se verificaron en los cuatro escenarios. Un ensayo mínimo
  confirmó que ese port omitía el enlace sin el índice explícito. No se cambiaron
  preferencias del navegador/OS ni se aceptó una prueba sin verificar el foco.

Tipos, lint, build API/web y seis casos de planificador aprobados. La CI queda
preparada para ejecutar Chromium en Linux tras el build; no se afirma que esta
modificación de CI ya haya corrido remotamente. Sin commit, push o despliegue en B7.

## Cobertura por criterio

| Criterio | Verificación prevista conservada | Evidencia | Límite de aceptación |
| --- | --- | --- | --- |
| HU-01.C01 | Elegir cliente/productor; el servidor rechaza admin y roles ajenos al registro público. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-01.C02 | Enviar nombre/correo/contraseña válidos; omitir cada obligatorio o usar formato inválido. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-01.C03 | Repetir correo normalizado y lanzar dos registros concurrentes con el mismo correo. | I histórica: T-007/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-01.C04 | Completar registro y observar confirmación; simular fallo y comprobar que no se confirma éxito. | I histórica: T-007/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-01.C05 | Consultar el usuario creado y el perfil obligatorio; forzar fallo de creación del perfil. | I histórica: T-007/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-01.C06 | Tras registrar cliente y productor pendiente, iniciar sesión con sus credenciales. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-01.C07 | Seleccionar productor y exigir nombre de negocio/finca y ubicación; cliente no requiere esos campos. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-02.C01 | Omitir correo o contraseña y completar ambos para enviar. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-02.C02 | Comparar acceso con contraseña correcta, incorrecta y correo inexistente. | I histórica: T-007/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-02.C03 | Entrar y navegar a una ruta protegida tras login correcto; repetir sin sesión. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-02.C04 | Introducir datos erróneos y recuperar el formulario sin perder campos no sensibles. | I histórica: T-007/T-013 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-02.C05 | Comparar cliente, productor y admin; invocar API de otro rol aunque no aparezca el enlace. | I histórica: T-007/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-02.C06 | Mantener sesión con actividad, cerrarla y expirar por inactividad; intentar reutilizar cookie revocada. | I histórica: T-007/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-02.C07 | Alcanzar límite de fallos configurado y probar durante/después del bloqueo; comprobar otra cuenta legítima. | I histórica: T-007/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-03.C01 | Abrir «¿Olvidó su contraseña?» desde login con ratón y teclado. | I histórica: T-008/T-013/T-014 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-03.C02 | Solicitar recuperación con correo registrado/no registrado e inválido. | I histórica: T-008/T-013/T-014; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-03.C03 | Solicitar y recibir enlace/código en buzón del entorno de pruebas; simular caída de correo. | I histórica: T-008/T-013/T-014; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-03.C04 | Establecer contraseña nueva y entrar; intentar luego con la anterior. | I histórica: T-008/T-013/T-014; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-03.C05 | Completar cambio y revisar confirmación y enlace para volver a login. | I histórica: T-008/T-013/T-014; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-03.C06 | Probar límites de la política definida y contraseñas que no la cumplen. | I histórica: T-008/T-013/T-014 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-03.C07 | Usar enlace válido, vencido, usado y dos consumos simultáneos. | I histórica: T-008/T-013/T-014 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-04.C01 | Consultar listado con datos y sin productores visibles; diferenciar vacío de error. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-04.C02 | Comparar tarjeta con nombre, ubicación y foto; repetir sin foto. | I histórica: T-011/T-012/T-013 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-04.C03 | Revisar listado a 360 px, tablet y escritorio en navegadores acordados. | I histórica: T-011/T-012/T-013 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-04.C04 | Seleccionar tarjeta y navegar al perfil correcto. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-04.C05 | Consultar listado/API y URL directa de A1, P1, R1, S1 y usuario inactivo. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-05.C01 | Comparar perfil público con negocio, descripción, ubicación, foto/contacto públicos guardados. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-05.C02 | Abrir catálogo de A1 con productos de A1 y A2 en la base. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-05.C03 | Revisar cada tarjeta: nombre, descripción, precio DOP, disponibilidad e imagen. | I histórica: T-011/T-012/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-05.C04 | Abrir desde catálogo los detalles de sus productos visibles. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-05.C05 | Publicar stock cero y stock positivo. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-05.C06 | Cambiar stock con catálogo abierto en otra sesión, sin recargar manualmente. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-06.C01 | Entrar desde catálogo y por URL de producto visible. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C02 | Contrastar nombre, descripción, precio, fotografías y stock contra API/base de pruebas. | I histórica: T-011/T-012/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C03 | Verificar nombre del productor propietario en el detalle. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C04 | Abrir perfil desde el enlace del productor. | I histórica: T-011/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-06.C05 | Consultar un producto de stock cero. | I histórica: T-011/T-012/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C06 | Actualizar inventario y observar un detalle ya abierto. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C07 | Seleccionar cantidades positivas válidas; probar cero, negativas, superiores al stock y fracciones no permitidas. | I histórica: T-011/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-06.C08 | Revisar unidad de cada producto por peso y por unidad de venta. | I histórica: T-011/T-012/T-013 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-07.C01 | Intentar alta como visitante, cliente, productor propio y admin; repetir pendiente/aprobado. | I histórica: T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-07.C02 | Crear con nombre, descripción, precio DOP y cantidad permitida. | I histórica: T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-07.C03 | Añadir fotografías válidas e intentar tipo inválido, archivo interrumpido y archivo ajeno. | I histórica: T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-07.C04 | Omitir cada obligatorio y manipular la petición para saltar validación UI. | I histórica: T-010/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-07.C05 | Probar precio cero/negativo y stock negativo; cero de stock válido. | I histórica: T-010/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-07.C06 | Publicar como aprobado y preparar como pendiente antes/después de aprobación. | I histórica: T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-07.C07 | Confirmar guardado público frente a privado y fallido. | I histórica: T-010/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-07.C08 | Elegir categoría/unidad válidas e intentar códigos inexistentes o inactivos. | I histórica: T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-08.C01 | Abrir sección propia con productor autenticado; repetir sin sesión/otro rol. | I histórica: T-009/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-08.C02 | Cambiar negocio, descripción, ubicación y contacto válido. | I histórica: T-009/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-08.C03 | Añadir y sustituir foto, probar archivo inválido. | I histórica: T-009/T-013 | V pendiente; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-08.C04 | Quitar negocio/ubicación obligatorios o enviar formatos inválidos. | I histórica: T-009/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-08.C05 | Guardar perfil de aprobado y consultar vista pública; repetir pendiente/suspendido. | I histórica: T-009/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-08.C06 | Guardar cambios válidos y simular error de persistencia. | I histórica: T-009/T-013; E-B7 complementario | V pendiente; Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-08.C07 | A1 intenta editar perfil de A2 por ID/cuerpo manipulados; inyectar estado o rol. | I histórica: T-009/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-09.C01 | Listar productos propios con estados visible/agotado/privado/oculto/baja y recursos de A2 presentes. | I histórica: T-010/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-09.C02 | Editar nombre, descripción, precio e imágenes; repetir sobre producto moderado. | I histórica: T-010/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-09.C03 | Actualizar cantidades de peso/entero; provocar dos escrituras con versión antigua. | I histórica: T-010/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-09.C04 | Cancelar/confirmar baja y repetirla. | I histórica: T-010/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-09.C05 | Enviar stock negativo desde API además de formulario. | I histórica: T-010/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-09.C06 | Pasar inventario positivo a cero. | I histórica: T-010/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-09.C07 | Cambiar stock con catálogo y detalle abiertos a la vez. | I histórica: T-010/T-012/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-09.C08 | A1 intenta editar/eliminar productos y asociar archivos de A2. | I histórica: T-010/T-012/T-013 | Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-21.C01 | Registrar productor y consultar estado, listado público y URL directa antes de aprobación. | I histórica: T-009/T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-21.C02 | ADM aprueba/rechaza pendientes y suspende aprobado; probar transición incompatible/concurrente. | I histórica: T-009/T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-21.C03 | Consultar público antes/después de aprobar/suspender y con sesión antigua del productor. | I histórica: T-009/T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |
| HU-21.C04 | Sprint 1: ocultar producto y editarlo como dueño. Sprint 3: moderación de reseñas, aplazada con HU-18. | I histórica: T-009/T-010/T-013 | Parcial por reseñas/pedidos aplazados; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-21.C05 | Sprint 1: listar usuarios como ADM. Sprint 2: consultar pedidos, aplazado con HU-14/HU-15. | I histórica: T-009/T-010/T-013 | Parcial por reseñas/pedidos aplazados; Sin recorrido DOM dedicado nuevo para esta fila; conservar evidencia previa y completar faltantes. |
| HU-21.C06 | Invocar panel y endpoints admin como visitante, cliente, productor y ADM. | I histórica: T-009/T-010/T-013; E-B7 complementario | Recorrido positivo y casos transversales; no todos los casos límite de la fila. |

## Acuerdos AX

| ID | Evidencia y límite |
| --- | --- |
| AX-10 | E-B7: privado, agotado, suspensión/no disponible, conflicto y error enfocado de login. Error/timeout/offline del sondeo: T-012; seis casos del planificador reejecutados en B7. |
| AX-01 | E-B7: producto privado antes de aprobación, visible después; suspensión retira detalle. Ocultación/baja y media: I histórica T-013, no nuevo recorrido completo. |
| AX-02 | E-B7: stock positivo a cero y detalle abierto actualizado automáticamente en cada motor; selección conservada. No diez muestras nuevas ni SLA Firestore/nube. Diez mediciones SQL históricas en B6 permanecen separadas. |
| AX-03 | E-B7: DOP/stock decimal por libra y selector decimal; unidades enteras y negativos: I histórica T-010/T-013. |
| AX-04 | Unicidad/rollback concurrentes: I histórica T-006/T-007/T-013; sin inyección nueva de fallo en B7. |
| AX-05 | E-B7: acceso, cambio de contraseña y reingreso. Revocación/expiración/sondeo sin actividad: I T-013/T-014; no todos los estados nuevos en navegador. |
| AX-06 | E-B7: envío/recepción por SMTP local real, enlace en navegador y nueva contraseña. Vencimiento/consumo concurrente/fallo SMTP: I histórica T-008/T-013; correo real de nube T-014. |
| AX-07 | E-B7: cliente/productor denegados en API administrativa y cliente en panel; admin aprueba/suspende. Matriz de todos los roles/estados/campos maliciosos: I histórica, no se vuelve a declarar completa aquí. |
| AX-08 | E-B7: PNG real subido, reprocesado y asociado por UI. Archivos falsos/excesivos/ajenos: I histórica T-010/T-013. |
| AX-09 | E-B7: dos editores sobre un producto, primer cambio persiste, segundo recibe conflicto y conserva valores. Transiciones administrativas concurrentes: I histórica. |

## RNF y brechas para B8/revisión del usuario

| RNF | Evidencia y límite |
| --- | --- |
| RNF-10 | Axe WCAG 2 A/AA y 2.1 A/AA, teclado de salto/error y etiquetas; solo páginas/estados del JSON. Sin lector de pantalla, conformidad total ni revisión visual por el agente. |
| RNF-01 | DOM sin desbordamiento horizontal a 360/768/1280 px en seis pantallas por escenario; texto largo incluido. Sin capturas/revisión visual ni móvil/tablet físicos. |
| RNF-02 | Recorridos automatizados reproducibles, sin ensayo con usuarios representativos ni validación del límite de cinco pasos; pendiente. |
| RNF-03 | No hay perfil 4G/volumen/caché fría-caliente ni diez muestras de carga; pendiente. No deducir rendimiento por duración de los tests. |
| RNF-04 | Versiones ejecutadas en JSON. Edge/Chrome reales instalados; Firefox/WebKit son builds Playwright. Faltan dos versiones estables por marca, Safari real, macOS/iOS y dispositivos físicos. |
| RNF-05 | Permisos reales de API/CSRF/identidad conservados y probados en recorridos. TLS/secretos/mail de nube: T-013/T-014. No auditoría de seguridad integral; avisos SDK previos siguen vigentes. |
| RNF-06 | Next/Nest y contratos separados; navegador accede a API, backend a Firestore. La migración D-018 reemplaza SQL en nube; SQL solo referencia histórica. No prueba de escala. |
| RNF-07 | No existe ventana mensual de medición que acredite 99 %; pendiente. |
| RNF-08 | Suite reproducible y CI preparada, código revisado por el mismo agente. Nuevos cambios locales; sin PR/merge/revisión ajena ni CI remota nueva ejecutada. |
| RNF-09 | Edición concurrente y datos exactos sobre Firestore real emulado. Historial API negativo previo conservado. Compra/reserva/pedido sigue fuera de Sprint 1. |

## Revisión que conserva el usuario

- Aspecto, contraste percibido, legibilidad y equivalencia con prototipos en registro, perfil, editor, catálogo/detalle y administración.
- Uso real con teclado/lector de pantalla, zoom y dispositivos disponibles; la automatización cubre solo sus condiciones registradas.
- Prueba de usabilidad con representantes y aceptación del PO; revisión ajena y PR según DoD.
- Confirmar en B8 qué versión se entrega: estas correcciones se han preparado localmente, sin publicación automática.

Fuentes de herramientas: [axe Playwright](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright), [navegadores Playwright](https://playwright.dev/docs/browsers). La auditoría automática no sustituye revisión manual.
