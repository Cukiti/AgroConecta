# T-013: evidencia y límites

Fecha: 2026-11-04, Windows/Node 24.12.0. Sin Cowork ni revisión visual.

- Quince casos reales Firestore HTTP/Admin SDK/emulador 1.22.0 demo aprobados
  (Node reporta 16 al contar el contenedor): unicidad concurrente, roles,
  CSRF/origen/DTO, perfiles concurrentes, media privada, inventario decimal,
  auditoría con rollback ante fallo, publicación, actualización concurrente,
  ocultación, baja idempotente, limpieza seca/aplicada, suspensión, reset concurrente,
  sesiones/sondeo/inactividad y bloqueo. El primer caso agrupa salud/reglas/catálogo.
- `npm test` completo: 92 casos anteriores aprobados sobre contratos/HTTP/SQL
  aislado/planificador. No acredita ejecución de los siete casos antiguos de
  navegador en esta migración.
- `npm run typecheck`, `npm run lint`, build API y build web aprobados.
- `scripts/test-hosting.mjs`: Edge sin interfaz sobre Next/Nest en un origen real
  `127.0.0.1:8089`, sin interceptar API ni fabricar respuestas. Rutas estáticas y
  UUID dinámicas responden; login real desde formulario, cookie `__session`
  HttpOnly, cuenta tras recarga y logout aprobados, sin errores JS ni peticiones
  API a otro origen. Build con NEXT_PUBLIC_API_URL vacío explícito en Node.
- Emulador Firestore sobre loopback; media en carpeta temporal nueva,
  no en Cloud Storage. No demuestra transporte de imágenes en nube.
- Word y dos migraciones mantienen las huellas de B0. No se han copiado datos
  locales a Firebase ni sobrescrito `.env`/`.env.local`.
- Proyecto agroconecta-2026, base `(default)` us-east1 con protección de borrado,
  reglas cerradas desplegadas. Bucket privado con IAM uniforme y prevención de
  acceso público. Runtime dedicado. CSRF generado sin impresión y guardado en
  Secret Manager. No hay clave de servicio descargada.
- Blaze/cuenta terminada 814BC4 autorizados. Presupuesto creado
  `6090beff-bfea-4c6b-9837-ec609c7efd5f`, USD 10/mes solo proyecto
  355734395395, umbrales reales 0.5/0.9/1.0. No es límite de cargos.
- Auditoría npm: seis moderados en producción, cero altos/críticos; actualización
  compatible ejecutada sin forzar cambios mayores. CLI con avisos adicionales.

Pendiente al escribir esta entrada: build de contenedor y smoke HTTPS en nube,
publicación Git/CI, SMTP y administrador productivo; revisión visual del usuario,
compatibilidad/carga/latencia y garantías de entrega de correo en producción.
