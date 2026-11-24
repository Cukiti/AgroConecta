# Personajes del acceso

Fecha: 2026-11-11. Crear cuenta e iniciar sesión.

A partir del 2026-11-11 el movimiento, el resalte y la pose elegida pasan a `specs/escenario-roles.md`. Aquí queda cómo se colocaron las primeras ilustraciones.

**Cambio del 2026-11-11:** los personajes dejan de ser pixel art. La idea se mantiene: productor a la izquierda, con cesta de cosecha; cliente a la derecha, mirando una fruta. Las ilustraciones de prueba están en `design/auth/productor.jpg` y `design/auth/cliente.jpg`. Los archivos de `design/aseprite/auth/` quedan aparte y no se usan en la página.

## Objetivo y fuera de alcance

Cuando alguien abre crear cuenta o iniciar sesión, ve a un productor a la izquierda y a un cliente a la derecha. En crear cuenta, elegir uno —en el dibujo o en la tarjeta— lo gira hacia la persona y lo hace sonreír. En iniciar sesión acompañan el formulario y no quedan elegidos.

Fuera de esta versión: sonido, animación de decepción, estas figuras en el mercado, el panel u otras pantallas, y redibujar el árbol, los iconos o los campos del formulario. No se publica hasta que se pida.

Boceto de pantallas: todavía no se pidió. Si se quiere corregir el encuadre antes de Aseprite, se puede bocetar `/registro` e `/iniciar-sesion` y enlazar ese lienzo aquí.

## Comportamiento

Cada figura es un humano en pixel art agrícola, de cuerpo entero, con la paleta ya usada por el árbol y los iconos. Lienzo lógico de 96 × 128. En pantalla ancha se muestra al doble, 192 × 256. Por debajo de 720 px se muestra a 96 × 128, los dos en una fila encima del formulario. El formulario no se estrecha. A 360 px no hay desborde horizontal.

El productor lleva cesta y está en su parcela. El cliente lleva una fruta del mercado. El productor queda a la izquierda del formulario y el cliente a la derecha. En teléfono, el productor es el de la izquierda de esa fila de arriba.

Cada figura tiene tres poses, a 100 ms por fotograma, en una hoja de sprites:

| Pose | Fotogramas | Qué se ve |
| --- | --- | --- |
| Reposo | 1–6, en bucle | Respira y parpadea |
| Encima | 7–14, en bucle mientras siga el puntero o el foco | El productor se agacha y cosecha. El cliente alza la fruta y la mira |
| Elegido | 15–22, una pasada | Se gira hacia quien mira y sonríe. El fotograma 22 se queda |

- En crear cuenta la opción Cliente ya viene marcada, como ahora. Al abrir, el cliente está en el fotograma 22 y el productor en reposo.
- Un clic en la figura o en la tarjeta Cliente / Productor marca el mismo rol. Las dos quedan pulsadas a la vez. La figura elegida pasa a la pose de sonrisa y la otra vuelve a reposo.
- Pasar el puntero o el foco por la figura que no está elegida muestra su pose de encima. La elección no cambia hasta el clic o hasta activar el botón con teclado.
- Pasar el puntero por la figura ya elegida no interrumpe la sonrisa.
- En iniciar sesión ninguna figura está elegida. El puntero muestra la pose de encima y, al salir, vuelve al reposo. No son botones y no entran en el tabulador.
- En una pantalla táctil, un toque en crear cuenta elige el rol. En iniciar sesión, un toque reproduce una vez la pose de encima y vuelve al reposo.
- Con movimiento reducido, se muestra solo el fotograma quieto de la pose vigente: el 1 en reposo y el 22 si está elegido. No hay bucle ni pose de encima.
- Si JavaScript no llega a preparar la hoja, se ve el fotograma quieto correspondiente. El formulario sigue pudiendo enviarse.
- El texto visible del formulario no cambia. El botón de la figura se anuncia como «Elegir productor» o «Elegir cliente» y expone si está pulsado.

## Casos límite

- No hay pose triste, de rechazo ni de derrota. Quien no está elegido está en reposo, o en la pose de encima solo mientras el puntero o el foco siguen ahí.
- Crear cuenta siempre tiene un rol marcado. No existe el estado de ninguno elegido.
- Iniciar sesión no guarda ni envía una elección de rol.
- El foco del teclado en la figura no elegida no marca el rol. Enter o Espacio sí.
- Cambiar de tarjeta a figura, o al revés, no deja las dos opciones marcadas a la vez.
- La pose no mueve los campos, el botón Ver contraseña ni el botón de enviar.
- Un puntero que entra y sale rápido no deja la pose de encima pegada.

## Archivos e interfaces

- Origen: `design/aseprite/auth/productor.aseprite` y `design/aseprite/auth/cliente.aseprite`.
- Hojas públicas: `apps/web/public/pixel/auth/productor.sheet.png` y `cliente.sheet.png`, más el fotograma quieto de cada pose.
- Presentación: un componente nuevo usado por `apps/web/app/components/auth-form.tsx`. El formulario sigue siendo el de `apps/web/app/registro/page.tsx` y `apps/web/app/iniciar-sesion/page.tsx`.
- En crear cuenta cada figura es un `button` con la clase `pixel-icon` en el sprite, para que la prueba de controles con icono siga pasando. `aria-pressed` coincide con el rol marcado.
- En iniciar sesión cada figura es una imagen con nombre accesible, no un control de formulario.
- Estilos en `apps/web/app/globals.css` o en la hoja de pixel ya existente. La fila ancha sustituye el ancho fijo de `.auth-main` solo en estas dos rutas.

## Verificación

En local, con el formulario real:

1. Abrir `/registro` a 1280 px. El cliente sonríe y el productor está en reposo, a los lados. Elegir Productor en la tarjeta: el productor gira y sonríe, y el cliente vuelve a reposo. Elegir Cliente en su figura: ocurre al revés. Pasar el mouse por el que no está elegido muestra la cosecha o la fruta sin cambiar el rol.
2. Recorrer con Tab hasta una figura y pulsar Enter. El rol cambia y la tarjeta correspondiente queda marcada.
3. Abrir `/iniciar-sesion`. Las dos están en reposo. El mouse muestra la acción y al salir vuelven al reposo. No se puede dejar una sonrisa fija. El tabulador no se detiene en las figuras.
4. A 360 px las figuras quedan arriba, el formulario se puede usar y `documentElement.scrollWidth` no supera el ancho de la ventana.
5. Con `prefers-reduced-motion: reduce`, solo se ven los fotogramas quietos.
6. `npm run test:integration` con `B7_BROWSER=Edge` sale 0. La auditoría de controles con icono no señala las figuras de crear cuenta.

## Tareas

- [ ] T-047 Dibujar al productor y al cliente · hecho: hay dos archivos Aseprite y sus hojas con reposo, encima y elegido · verif: cada hoja mide 22 fotogramas de 96 × 128 y el fotograma 22 es la sonrisa de frente · spec: specs/personajes-acceso.md
- [ ] T-048 Colocar las figuras en el acceso · depende: T-047 · hecho: en escritorio flanquean el formulario y en teléfono quedan arriba, sin desborde a 360 px · verif: `/registro` e `/iniciar-sesion` a 1280 y 360; el formulario y Ver contraseña siguen usables · spec: specs/personajes-acceso.md
- [ ] T-049 Encender reposo, encima y elegido · depende: T-048 · hecho: la tarjeta y la figura marcan el mismo rol; en iniciar sesión nadie queda elegido · verif: clic, Tab y Enter en `/registro`; mouse que entra y sale en `/iniciar-sesion`; movimiento reducido deja el fotograma quieto · spec: specs/personajes-acceso.md
- [ ] T-050 Cerrar la prueba del acceso · depende: T-049 · hecho: la suite de integración acepta los botones de las figuras · verif: `npm run test:integration` con `B7_BROWSER=Edge` sale 0 y la auditoría de iconos no falla en crear cuenta · spec: specs/personajes-acceso.md
