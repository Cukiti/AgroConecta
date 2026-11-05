# T-024 · B Valle al amanecer

2026-11-05. Usuario cambia A por B y pide siguiente. Implementación local proporcionada al prototipo; no publicación, cuentas, datos o configuración de nube modificados.

- Portada `/`: paisaje estático, árbol V3 existente y textos/acciones sobre panel opaco `#fffdf6`. El fondo usa imagen decorativa con alt vacío; sin interacción o foco. Color base cuando falla la carga.
- Original B conservado en design/backgrounds; `scripts/prepare-valley-background.mjs` genera WebP escritorio 1600×900 / 73.120 bytes y móvil 800×800 / 27.178 bytes. Móvil recorta los 600×600 inferiores centrales del original y escala a 800. Solo los derivados se sirven al navegador; picture selecciona móvil hasta 760 px.
- `npm run build -w @agroconecta/web`: salida 0, compilación/TypeScript/rutas correctas.
- `npm run lint`: salida 0, sin advertencias.
- `node scripts/test-pixel-web.mjs`: salida 0. Informe [JSON](t024-pixel-web.json): textos de portada >=4,5:1 sobre superficies opacas, variantes correctas y sin overflow/solape a 360/768/1280; zoom CSS 200 %, controles/fallback, movimiento reducido sin atlas y SSR con JS deshabilitado. Capturas inspeccionadas por el agente, no aprobación del usuario.
- Revisión visual: [móvil](t024-home-360.png), [tablet](t024-home-768.png), [escritorio](t024-home-1280.png). Fondos/paneles revisados; árbol e iconos conservados.

Límites: contraste medido de textos de portada, no certificación WCAG global; zoom CSS no sustituye zoom nativo/dispositivos reales. No ensayo nuevo de red 4G/carga lenta o SLA. El fondo es estático; no añade movimiento a la brisa existente. No cambios de API/negocio, por lo que no se repite la suite de datos. Revisión estética del usuario pendiente. Preview remoto conserva T-023 hasta una entrega posterior.
