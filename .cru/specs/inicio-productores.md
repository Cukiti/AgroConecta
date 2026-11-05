# Inicio según la sesión y descubrimiento de productores

2026-11-05 · T-032. Propuesta para el prototipo basada en `Ilustraciones/screens/01-catalogo.png`. La ilustración usa fotos protagonistas, tarjetas claras y enlaces cortos. Sus personas, productos y cifras son ficticios. Se toma esa composición como referencia, conservando Valle al amanecer, el árbol y la identidad pixel art del inicio.

## T-033 · Corregir «Ya tengo cuenta»

Antes de T-033, `apps/web/app/page.tsx` dibujaba el enlace a `/iniciar-sesion` sin condición. La cabecera sí consultaba `AuthProvider` y podía mostrar «Mi cuenta» mientras el enlace de la portada seguía visible. La corrección en local usa un componente cliente para la acción secundaria que reutiliza `useAuth()`.

| Estado | Acción secundaria propuesta |
| --- | --- |
| Sesión por comprobar | Reservar el espacio sin mostrar un enlace de invitado mientras responde `/auth/me`. |
| Visitante o sesión vencida | «Ya tengo cuenta» → `/iniciar-sesion`. |
| Cliente o administrador | «Mi cuenta» → `/cuenta`. |
| Productor | «Mi panel» → `/productor` cuando esté habilitado el módulo de demo. Usar `/cuenta` en los demás casos. |
| Error de conexión sin sesión verificada | Mostrar «Comprobar sesión» con reintento. La exploración pública sigue disponible. |

«Explorar productores» sigue siendo la acción principal en todos los estados. Verificar una recarga con sesión, inicio de sesión, regreso a `/`, cierre de sesión y una respuesta lenta o fallida de `/auth/me`. No mostrar «Ya tengo cuenta» a un usuario con sesión ni durante la comprobación inicial.

## T-034 · Ideas para un inicio más vivo

1. **Conoce a quienes cultivan (recomendada).** Justo debajo del valle, mostrar hasta cuatro productores en tarjetas con foto amplia, finca, localidad y «Ver perfil y catálogo». La persona que entra puede conocer una finca desde el inicio. Cerrar la sección con «Ver todos los productores».
2. **Cosechas disponibles.** Mostrar una fila de productos como en la ilustración, con foto, precio por unidad, nombre del productor y enlace a la ficha. Se puede complementar con atajos a categorías reales como Frutas, Vegetales, Granos y Tubérculos. Tiene más valor cuando el catálogo cuenta con suficiente stock y el módulo de compras está habilitado.
3. **Una finca en portada.** Dar más espacio a una finca con buena foto, su descripción y un acceso al catálogo. Reservar esta variante para cuando se decida cómo elegir la finca y exista material visual suficiente. Evitar rotaciones automáticas en la primera entrega.

### Primera versión propuesta

- Mantener el hero y colocar «Conoce a quienes cultivan» inmediatamente después, antes de las tarjetas introductorias actuales. Usar superficies crema, encabezados verdes y un acento ocre como en la ilustración. En escritorio mostrar hasta cuatro tarjetas en fila y en móvil apilarlas sin desplazamiento horizontal.
- Consultar `GET /api/v1/producers?page=1&pageSize=4` con el cliente API existente. El directorio público ya excluye perfiles pendientes, rechazados o suspendidos. Mantener el orden actual del directorio y evitar la etiqueta «destacado» mientras no haya selección editorial. Reutilizar la presentación de `/productores` y enlazar a `/productores/[id]`.
- Usar la miniatura del perfil si existe. Si falta, mostrar el emblema o una ilustración agrícola genérica identificable como decorativa. Las fotos de la propuesta no representan a los productores de la base de datos. Si hay entre uno y tres productores, mostrar los que existan. Si no hay ninguno, mostrar «Pronto podrás conocer a nuestros productores», con acceso al directorio.
- Reservar espacio para la carga, mostrar un reintento si falla y conservar el foco visible. La consulta puede ejecutarse al entrar o reintentar. El inicio no necesita sondeo continuo del directorio. El inventario sigue consultándose en las pantallas de catálogo existentes.
- Verificar perfiles aprobados y excluidos, fotos presentes y ausentes, enlaces correctos, carga/error/ausencia de datos y disposición a 360, 768 y 1280 px. La revisión visual del usuario queda separada de estas comprobaciones.

## Continuidad

T-033 y T-034 se implementaron y comprobaron en local. La portada muestra la rejilla de productores públicos debajo del valle. Las cosechas y la finca en portada son opciones para una iteración posterior. La revisión visual del usuario sigue pendiente.
