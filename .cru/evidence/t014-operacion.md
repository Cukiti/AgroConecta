# T-014: correo y administrador verificados

Fecha: 2026-11-04, America/Santo_Domingo.

## Resultado

- Administrador **Cukiti**, `developercukiti@gmail.com`, creado por vía interna;
  ID `7cd48b6e-67f2-477f-9629-418b4cbf411b`, rol `admin`. Cloud Run Job
  `agroconecta-admin-bootstrap-sfnzg` terminó correctamente con la imagen publicada.
- `scripts/test-admin-cloud.mjs`: salida 0, acceso inicial y lecturas `me`,
  `admin/users`, `admin/producers`, `admin/products` por HTTPS, sesión cerrada.
- Proveedor existente Brevo, servidor `smtp-relay.brevo.com`, puerto 587 con TLS y
  dirección remitente verificada `developercukiti@gmail.com`. La cuenta Brevo tiene
  otro remitente/clave de una aplicación anterior: se conservaron sin cambios.
- Usuario confirmó expresamente generar `AgroConecta-produccion-20261104`, estándar,
  vencimiento 2027-11-04, y guardar la clave en Secret Manager del proyecto propio.
  La vista Brevo mostró la clave nueva activa y la anterior activa, sin revelar su
  contenido en el registro. La clave completa se transfirió entre ambas UI con
  salida oculta; no se usaron archivos, argumentos ni portapapeles para esa clave.
- Secret Manager confirmó versión 1 habilitada de `agroconecta-smtp-password`.
  Usuario SMTP en `agroconecta-smtp-user:2`; bytes exactos comprobados. Versión 1,
  que tenía un salto de línea del pipeline, quedó deshabilitada y no se usa.
- Runtime con acceso SecretAccessor solo sobre los secretos necesarios; el permiso
  temporal sobre `agroconecta-admin-bootstrap` se retiró tras el alta. La versión 1
  del bootstrap se deshabilitó al establecer la contraseña propia.
- Revisión `agroconecta-00002-vsb`, 100 % de tráfico. Se añadieron variables SMTP y
  referencias de secretos sin reconstruir la aplicación ni eliminar CSRF/configuración.
- `scripts/verify-recovery-cloud.mjs`: salida 0. Solicitud real HTTP 202, incremento
  de credentialVersion, reset consumido y sesión administrativa anterior rechazada
  con 401. El script no conoce la contraseña elegida ni lee el enlace de recuperación.
- Usuario comunicó recepción, cambio de contraseña y acceso correcto. Una lectura
  intermedia aún veía la versión anterior; se mantuvo la tarea abierta. La comprobación
  posterior confirmó el cambio y la página HTTPS `/cuenta` mostró «Hola, Cukiti»,
  `developercukiti@gmail.com`, tipo «Administrador» y acceso a administración. Se
  dejó la sesión del usuario abierta; no se introdujo ni capturó su contraseña.

## Conservación y comprobaciones

- `scripts/deploy.ps1` usa `--update-env-vars`/`--update-secrets` para conservar SMTP
  y otros ajustes del operador en publicaciones futuras. La ayuda local gcloud
  confirma que `--set-*` habría borrado entradas existentes.
- Parser PowerShell, sintaxis Node de ambos diagnósticos, `npm run lint` y
  `git diff --check` correctos. Sin cambios al runtime/contratos: no se repitieron
  suites de B0 a B6, ya aprobadas en T-013. El ensayo SMTP/admin es real de nube.
- No se modificaron datos SQL locales, Word, migraciones ni claves de otra aplicación.
  No hubo suscripción nueva, creación de cuenta Brevo, captura de contraseña del
  usuario, concesión de permisos a otra cuenta Google ni revisión visual Cowork.
- La cuenta Google inicialmente seleccionada en la UI no tenía acceso al proyecto:
  se cambió a la sesión propietaria existente, sin modificar IAM de esa persona.
- No se afirma SLA/carga/compatibilidad/DoD. SMTP conserva la cola en memoria y la
  dependencia del proveedor; dominio autenticado propio y entrega duradera siguen
  como límites de operación ya documentados. B7/B8 pendientes.
