# Fondos propuestos · T-022

**Vigente: B · Valle al amanecer (T-024, 2026-11-05).** El usuario sustituye A por B y solicita continuar. Integrado localmente solo en el inicio; la historia de exploración que sigue se conserva. Derivados en `apps/web/public/backgrounds/`: escritorio 1600×900 / 73.120 bytes, móvil 800×800 / 27.178 bytes. Regenerar con `node scripts/prepare-valley-background.mjs` (Sharp existente). Sin cambios al PNG original o al árbol Aseprite. Evidencia: [.cru/evidence/t024-fondo.md](../../.cru/evidence/t024-fondo.md). Sin publicación en esta tarea.

Tres conceptos generados con la herramienta integrada image_gen, sin CLI/API externa y sin modificar el árbol Aseprite aprobado. Los originales del generador se conservaron y estas copias están dentro del proyecto. Prompt completo de cada opción en [prompts.json](prompts.json).

| Opción | Propuesta | PNG original |
| --- | --- | --- |
| A · Recomendación | [Jardín en los márgenes](a-jardin-margenes.png): cultivo en los bordes y centro marfil despejado | 1672×941; 1.900.684 bytes |
| B | [Valle agrícola al amanecer](b-valle-amanecer.png): paisaje y profundidad en la portada | 1672×941; 1.618.777 bytes |
| C | [Papel con trazos de cultivo](c-papel-surcos.png): textura cálida y decoración tenue | 1672×941; 2.024.379 bytes |

Son imágenes de exploración, no fondos ya elegidos, optimizados o aplicados. A acompaña mejor al árbol sin añadir otro punto focal. B tiene más presencia visual y requiere proteger textos. C contiene un árbol de línea secundario en el margen, que deberá revisarse al adaptar la composición con el árbol principal.

El usuario eligió A en respuesta a la consulta de dirección visual. La integración posterior T-024 debe preparar versiones por viewport, medir el peso/contraste y mantener paneles opacos en formularios/administración. Los PNG de ~2 MB no se copian al directorio público ni a la imagen Cloud Run durante esta fase spec; la elección no es una activación o publicación inmediata.

Especificación y criterios: [.cru/specs/fondos-y-vida-visual.md](../../.cru/specs/fondos-y-vida-visual.md).
