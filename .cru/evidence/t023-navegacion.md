# T-023 · Revisión administrativa tras cambiar de sección

2026-11-05. Corrección expresamente solicitada dentro de una petición Real Use spec de fondos.

## Reproducción previa

Con el build existente (código 8d9697c), Edge, Next/Nest compilados, Firestore demo y SMTP RAM:

1. Crear productor de ensayo y entrar como administrador del entorno aislado.
2. Abrir `/admin/productores/:id`; la revisión está visible.
3. Pulsar Usuarios y Productores; pulsar Revisar del mismo productor.
4. Fallo reproducido: URL seguía apuntando al detalle y el enlace existía, pero el encabezado de revisión no reaparecía; expectativa de visibilidad falló a los 3 s. Resultado fallido conservado en `t023-reproduccion.json`.

La vista cambiaba pestañas y limpiaba selected en estado local sin navegar a la sección. El enlace al href actual no restablecía ese estado. La limpieza por filtro podía causar la misma condición.

## Corrección

- Usuarios y Productores son enlaces de navegación reales con apariencia de botón, sección marcada por aria-current y sus URLs correspondientes.
- Se elimina la copia local de la pestaña; la ruta inicial define la sección. La vista se reinicializa por sección/productor, evitando selección arrastrada entre rutas.
- Activar Revisar selecciona explícitamente el productor, incluso cuando el href ya es la URL actual por un filtro. Se preserva abrir enlaces con Ctrl/Meta/Shift/Alt u otro botón, sin alterar la pestaña de origen.
- Se conservan los endpoints, permisos/CSRF, filtros, listas, formulario de moderación, etiquetas e iconos. No cambia la creación de cuentas administrativas.

## Verificación

- Build API/web y comprobación TypeScript de Next: salida 0; lint salida 0.
- Integración final en Edge 156.0.4314.58, Chrome 156.0.8078.80, Firefox Playwright 157 y WebKit Playwright Windows 27.2: salida 0, cuatro escenarios más contenedor; 108 checks y 32 auditorías axe sin infracciones detectadas. Incompletos de contraste se conservan como tales; caso del punto decorativo ya clasificado en b8-contraste.
- Nuevos ensayos por motor: Revisar → Usuarios → Productores → Revisar mismo productor; filtro y reapertura por Enter; URLs canónicas de sección, Atrás/Adelante que recuperan revisión/usuarios. Se mantienen alta/perfil/producto/aprobación/catálogo/inventario/conflicto/suspensión/recuperación/roles del recorrido existente.
- Primer pase completo aprobado; se preservó después la apariencia original de botón de los enlaces y se repitió build/suite completa sobre la versión final. No se consideró aprobada la reproducción fallida.
- Salida actual configurable mediante AGRO_INTEGRATION_REPORT, por defecto t023-integracion.json, para preservar los reportes históricos de T-020/B7. No se borran esos archivos.

Revisión de otros bugs acotada a navegación/selección/teclado/historial relacionados; no se afirma que el proyecto esté libre de errores. Sin cuentas/datos reales, cambios de API/schema/.env/secretos o creación administrativa interactiva. Publicación del arreglo al preview B8 se documentará en su evidencia de entrega; los fondos no se activan por este arreglo.

## Entrega remota comprobada

Código a0abc9ca2e8c56cd960c78c3a7e7c0f0fa099887 en PR #1. CI 42031021866 y 42031013004 SUCCESS; Cloud Build e4161297-ff8f-448b-8185-29780be893b6 SUCCESS. Imagen `sha256:13d8218066daa9125a9a826d069fe7b3cb622ca10f130926053b1f1956c99830`, revisión agroconecta-b8-review-00003-xld, Hosting d57c95a71f36a5ac. Misma URL b8-review, vence 2026-11-12 09:02:40 -04.

`t023-preview.json`: comprobación HTTPS de lectura aprobada; bundle nuevo de navegación servido, salud Firestore OK, endpoints administrativos anónimos 401 y navegador sin sesión pide entrar, árbol foreground idéntico por hash, ningún fondo propuesto activado. No se usó la sesión o contraseña del administrador real para repetir la operación: el recorrido autenticado completo se verificó en el entorno aislado de los cuatro motores.

Referencias de secretos de ambos servicios idénticas antes/después; live 100 % en agroconecta-00002-vsb y Hosting 704f4e919215e67b conservados. Sin escrituras de prueba en datos reales en esta entrega. Aviso conocido de sincronización Firebase Auth conservado; la aplicación utiliza sus sesiones propias. Selección posterior A registrada en documentación, no cambia esta imagen de aplicación.
