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

## Resultado de despliegue y comprobación real

- Firebase Hosting: https://agroconecta-2026.web.app, reenvío a Cloud Run agroconecta us-east1. Revisión lista `agroconecta-00001-95r`, tráfico 100 %.
- Imagen final `us-east1-docker.pkg.dev/agroconecta-2026/agroconecta/app:release-20261104`, digest `sha256:d90ba516e4dc98f1a4327c3b47eccd2079c302e740613bbdffe8299609bf8c7c`.
- Cloud Build inicial `7930bc08-e507-4eb3-9345-312cc7db8534` y final `ec313f14-8888-4340-9d5b-559bd0db9b9e`: SUCCESS. El final incluye todo el código del runtime publicado; scripts de diagnóstico y registro añadidos después no cambian ese runtime.
- Catálogo creado por Cloud Run Job con identidad runtime; ejecución final `agroconecta-catalog-gwsnq` aprobada sobre la imagen final. Lectura posterior por conector confirma las cuatro categorías y cuatro unidades acordadas. Primer intento del job falló porque PowerShell convirtió el CSV de variables sin comillas; corregido, reejecutado y documentado en scripts/deploy.ps1.
- CI GitHub Linux: https://github.com/Cukiti/AgroConecta/actions/runs/41902575505, SUCCESS sobre commit inicial `2b75023`. Incluye tipos/lint, npm test, emulador Firestore y compilación. Cambios finales de documentación/diagnóstico no requieren repetir toda la suite.
- `node scripts/test-cloud.mjs` salida 0: rutas SSR por HTTPS, health Firestore real, catálogo, registro/login, cookie Secure/HttpOnly __session reenviada por Hosting, me, CSRF, subida raster y descarga Cloud Storage por API, privacidad anónima 404, producto privado de productor pendiente, stock cero y logout con sesión revocada.
- Se eliminaron solo seis documentos sintéticos (usuario, índice de correo, perfil, sesión, media y producto) y sus dos objetos de imagen. Conector confirma users/profiles/products/media vacíos después; categorías/unidades conservadas. Sin copiar datos locales ni publicar productos de prueba.
- Primer lanzamiento del diagnóstico falló antes de crear datos porque Windows PowerShell bloqueaba gcloud.ps1; se usó PowerShell 7, ya disponible, sin cambiar políticas globales. El diagnóstico completo posterior aprobó.
- Límite final: SMTP/admin sin configurar, registrados como T-014. B7/B8, revisión visual, carga/compatibilidad, SLA en nube, entrega duradera del correo y seis avisos moderados transitivos del SDK siguen explícitos. T-013 completa el hosting/persistencia, no toda la DoD del producto.
