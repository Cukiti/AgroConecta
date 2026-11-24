# T-024 · B Valle al amanecer

2026-11-05. Usuario cambia A por B y pide siguiente. Implementación local proporcionada al prototipo; no publicación, cuentas, datos o configuración de nube modificados.

- Portada `/`: paisaje estático, árbol V3 existente y textos/acciones sobre panel opaco `#fffdf6`. El fondo usa imagen decorativa con alt vacío; sin interacción o foco. Color base cuando falla la carga.
- Original B conservado en design/backgrounds; `scripts/prepare-valley-background.mjs` genera WebP escritorio 1600×900 / 73.120 bytes y móvil 800×800 / 27.178 bytes. Móvil recorta los 600×600 inferiores centrales del original y escala a 800. Solo los derivados se sirven al navegador; picture selecciona móvil hasta 760 px.
- `npm run build -w @agroconecta/web`: salida 0, compilación/TypeScript/rutas correctas.
- `npm run lint`: salida 0, sin advertencias.
- `node scripts/test-pixel-web.mjs`: salida 0. Informe [JSON](t024-pixel-web.json): textos de portada >=4,5:1 sobre superficies opacas, variantes correctas y sin overflow/solape a 360/768/1280; zoom CSS 200 %, controles/fallback, movimiento reducido sin atlas y SSR con JS deshabilitado. Capturas inspeccionadas por el agente, no aprobación del usuario.
- Revisión visual: [móvil](t024-home-360.png), [tablet](t024-home-768.png), [escritorio](t024-home-1280.png). Fondos/paneles revisados; árbol e iconos conservados.

## Entrega del preview · 2026-11-05

- Código `6800fbea9605dd1bebe33fea707bcc04c05da193`, rama `feature/entrega-sprint-1`; GitHub Actions push `42068450093` y PR `42068460568` SUCCESS.
- Cloud Build `aa286509-aa23-407f-8250-5427aabc2998` SUCCESS. Imagen `us-east1-docker.pkg.dev/agroconecta-2026/agroconecta/app@sha256:61b1ce481e14d5de7d4a583b46f9a71ff0c6d644a152885b4d21e6ecf1d242cb`.
- Preview: [agroconecta-2026--b8-review-rlfg6i2f.web.app](https://agroconecta-2026--b8-review-rlfg6i2f.web.app), Cloud Run `agroconecta-b8-review-00004-8pv`, Hosting version `5b6650754d609e78`, expira 2026-11-12 09:02 hora de Santo Domingo.
- Smoke HTTPS Edge headless, 360/768/1280: HTTP 200, selección correcta del WebP móvil/escritorio, imagen cargada, panel opaco, título presente, sin overflow horizontal ni errores JS. Captura remota: [preview escritorio](t024-preview-1280.png).
- Canal live continúa en Hosting `704f4e919215e67b` y servicio `agroconecta`; no se desplegó la página pública. No se tocaron secretos o datos.

Límites: contraste medido de textos de portada, no certificación WCAG global; zoom CSS no sustituye zoom nativo/dispositivos reales. No ensayo nuevo de red 4G/carga lenta o SLA. El fondo es estático; no añade movimiento a la brisa existente. No cambios de API/negocio, por lo que no se repite la suite de datos. Revisión estética del usuario pendiente.

## Publicación principal · 2026-11-05

Por petición expresa «Llevalo al enlace principal», se promueve la misma imagen verificada del preview al servicio `agroconecta`: digest sha256:61b1ce481e14d5de7d4a583b46f9a71ff0c6d644a152885b4d21e6ecf1d242cb. Revisión `agroconecta-00005-nwc`, 100 % latest; WEB_ORIGIN=https://agroconecta-2026.web.app. Hosting mantiene su rewrite existente al servicio principal, sin cambiar reglas de base de datos.

Comprobación HTTP del enlace principal: portada 200, markup valley-landscape y título presentes; WebP escritorio 200 image/webp 73.120 bytes y móvil 200 image/webp 27.178 bytes. No se cambian cuentas o datos. Esta promoción no declara completada la aceptación académica/DoD.
