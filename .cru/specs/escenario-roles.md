# Escenario de roles

Fecha: 2026-11-11. Sustituye el movimiento y la elección de `specs/personajes-acceso.md`. Las ilustraciones de reposo siguen siendo `apps/web/public/figuras/productor.jpg` y `cliente.jpg` (las mismas de `design/auth/`).

## Objetivo y fuera de alcance

En crear cuenta y en iniciar sesión, un productor queda a la izquierda del formulario y un cliente a la derecha. En crear cuenta, el rol marcado se ve en la pose de ofrecimiento. En iniciar sesión los dos acompañan en reposo y, si la entrada es de cliente o productor, el suyo celebra un momento antes de pasar a la cuenta.

Fuera de esta versión: sonido, pose de decepción, estas figuras en el mercado o en el panel, redibujar el árbol, los iconos o los campos, y publicar. El clic en el personaje no elige el rol. No se cambia la API NestJS ni el contrato de login.

Boceto de pantallas: no se pidió. Si hace falta corregir el encuadre antes de programar, se puede bocetar `/registro` e `/iniciar-sesion`.

## Comportamiento

Los valores de rol del componente son `client` y `producer`, los mismos del radio. No se usa `cliente` ni `productor` en el código, para no traducir el formulario.

Hay cuatro imágenes con fondo transparente, lienzo 800×1200, pies en la misma línea y menos de 150 KB cada una. La sombra elíptica es CSS, no va en el archivo.

| Archivo | Qué se ve |
| --- | --- |
| `public/personajes/productor-idle.webp` | La ilustración actual, de cuerpo entero, sin fondo |
| `public/personajes/productor-selected.webp` | El mismo productor, de frente, sonriendo, ofreciendo la canasta |
| `public/personajes/cliente-idle.webp` | La ilustración actual, de cuerpo entero, sin fondo |
| `public/personajes/cliente-selected.webp` | El mismo cliente, de frente, sonriendo, con el mango y el pulgar arriba |

Prompts de las poses nuevas, usando la imagen de reposo ya recortada como referencia:

- Productor: mismo personaje, cara, ropa, sombrero y canasta; mismo estilo, iluminación y tamaño; pies en la misma altura; de frente, sonrisa cálida, canasta un poco hacia adelante. Fondo idéntico al original. Sin texto.
- Cliente: mismo personaje y traje; mismo estilo, iluminación y tamaño; pies en la misma altura; de frente, sonrisa, mango en una mano y pulgar arriba en la otra. Fondo idéntico al original. Sin texto.

Después se quita el fondo, se revisan halos en el pelo y el sombrero, se iguala el lienzo y se exporta WebP.

`RoleStage` recibe `hoveredRole`, `selectedRole` y `children`, y puede avisar `onHoverChange`. Envuelve la tarjeta del formulario. Las páginas `/registro` e `/iniciar-sesion` siguen siendo de servidor y no se reescriben: el estado ya vive en `AuthForm`, que es cliente.

Escritorio (1024 px o más): tres columnas, productor, formulario, cliente. El formulario conserva la columna central de como máximo 560 px. El personaje mide `clamp(360px, 60vh, 620px)` de alto y el ancho es automático. Tablet (768–1023 px): las mismas tres columnas, con personajes más bajos, `clamp(220px, 40vh, 420px)`. Móvil (menos de 768 px): los dos arriba, en fila, como máximo 140 px de alto, y el formulario debajo. Los pies se alinean sobre una sombra `radial-gradient` hecha con colores de `apps/web/app/globals.css` (`#193d30` y `#dde4d8`). No hay `100vw` ni scroll horizontal.

Las imágenes van con `next/image`, `alt=""` y `aria-hidden="true"`. No reciben foco ni entran en el tabulador. Solo se animan `transform` y `opacity`.

- En reposo flotan: `translateY` de 0 a -4 px y `scale` de 1 a 1.01, unos 4 s, ease-in-out. El cliente empieza unos 1.2 s después. La animación va en un envoltorio, no en la imagen. Se pausa cuando la pestaña no está visible.
- Al pasar el mouse por el personaje, al pasar el mouse por su tarjeta o al enfocar su radio, sube `translateY(-10px)` y `scale(1.04)` en 250 ms, y aparece un brillo suave con `#245c40` o `#dfe9d5`. El otro baja a opacidad 0.85. Al salir, todo vuelve. El aviso `onHoverChange` marca la tarjeta con la clase `selected` que ya tiene, sin cambiar el radio.
- En crear cuenta, Cliente empieza marcado. Al cargar se ve ya su pose elegida, sin rebote. El rebote solo ocurre cuando la persona cambia el radio.
- Al elegir un rol: la imagen de reposo y la elegida se cruzan en 350 ms, hay un rebote de escala de unos 600 ms (1, 1.06, 0.98, 1.02, 1), el brillo pulsa dos veces y después queda una respiración más leve. El otro vuelve a reposo con opacidad 0.7. Encima del ya elegido solo crece el brillo; no cambia de pose.
- En iniciar sesión nadie está elegido. El mouse sobre un personaje lo resalta y al salir vuelve. Un acierto de cliente o productor pone a ese personaje en la pose elegida, espera unos 900 ms y entra a la cuenta con `router.replace('/cuenta')`. Un acierto de administrador no elige a nadie y entra sin esperar. Un fallo deja el reposo. Con movimiento reducido, el cambio de imagen es instantáneo y la entrada no espera.
- Mientras espera, el botón de enviar sigue deshabilitado. Si se abandona la pantalla, la espera se cancela.

Con `prefers-reduced-motion: reduce` no hay flotación, rebote ni pulso.

## Casos límite

- Crear cuenta siempre tiene un rol. No existe «ninguno elegido».
- El personaje no es un botón. Un clic o un toque no cambia el radio. En el teléfono la elección se hace solo en las tarjetas.
- Un puntero que entra y sale rápido no deja el resalte pegado.
- El foco del teclado está en el radio, no en la imagen. Tab recorre el formulario como ahora.
- Administrador: `response.data.role` ya viene en la respuesta (`client`, `producer` o `admin`). No se modifica la API. Si es `admin`, no hay pose ni espera.
- La navegación de éxito sigue siendo `replace`, no `push`, para no dejar el formulario en el historial.
- La pose no mueve campos, Ver contraseña ni el botón de enviar.
- Si las dos poses no comparten pies, el cruce salta. Eso se corrige en las imágenes, no con un desplazamiento distinto en código.
- No se publica por estas tareas.

## Archivos e interfaces

Nuevos:

- `apps/web/public/personajes/productor-idle.webp`
- `apps/web/public/personajes/productor-selected.webp`
- `apps/web/public/personajes/cliente-idle.webp`
- `apps/web/public/personajes/cliente-selected.webp`
- `apps/web/app/components/personajes/role-stage.tsx`
- `apps/web/app/components/personajes/role-stage.module.css`

Se toca `apps/web/app/components/auth-form.tsx`: el estado `role` (línea 65) pasa como `selectedRole`; el envoltorio `auth-figures` (líneas 180-369) pasa a `RoleStage`; las dos `RoleFigure` (líneas 181-186 y 363-368) salen. En los radios (líneas 199-221) se añaden `onMouseEnter`, `onMouseLeave`, `onFocus` y `onBlur` sin cambiar `onChange` ni el marcado. En el envío con éxito (líneas 121-123) se espera solo si el rol es `client` o `producer`.

No se reescriben `apps/web/app/registro/page.tsx`, `apps/web/app/iniciar-sesion/page.tsx`, `globals.css` ni la API. La ruta temporal `/prueba-personajes` se retira al colocar el escenario. Los colores salen de `apps/web/app/globals.css`; ahí están escritos en hexadecimal, no como variables.

## Verificación

En local, con el formulario real:

1. Los cuatro WebP existen, pesan menos de 150 KB, miden 800×1200 y, superpuestos, los pies coinciden.
2. `/registro` a 1440, 1024 y 768 px: productor, formulario, cliente; el formulario no se estrecha respecto de la columna de 560 px. A 360 px los dos personajes quedan arriba, de no más de 140 px, y `documentElement.scrollWidth` no supera el ancho.
3. Al abrir `/registro`, el cliente ya está en la pose elegida y no rebota. Cambiar a Productor en la tarjeta cruza la imagen, rebota una vez y atenúa al cliente. El mouse sobre el personaje o sobre la tarjeta se siente igual. Tab llega al radio y lo resalta; no se detiene en la imagen.
4. `/iniciar-sesion`: los dos en reposo. El mouse resalta y al salir vuelve. Un login de cliente o productor celebra y entra a `/cuenta`. Un administrador entra sin celebración ni espera. Un fallo no cambia la pose. Con movimiento reducido no hay bucle y la entrada no espera.
5. La consola no muestra avisos de hidratación. `npm run test:integration` con `B7_BROWSER=Edge` sale 0.

## Tareas

- [ ] T-051 Preparar las cuatro poses · hecho: hay reposo y pose elegida de productor y cliente, transparentes y con los pies alineados · verif: los cuatro WebP están en `public/personajes/`, miden 800×1200 y cada uno pesa menos de 150 KB · spec: specs/escenario-roles.md
- [ ] T-052 Colocar el escenario quieto · depende: T-051 · hecho: en crear cuenta los dos flanquean el formulario y en el teléfono quedan arriba, solo con la imagen de reposo · verif: `/registro` a 1440, 1024, 768 y 360 px sin scroll horizontal; los pies caen sobre la sombra; el formulario sigue usable · spec: specs/escenario-roles.md
- [ ] T-053 Encender reposo y resalte · depende: T-052 · hecho: flotan desfasados y el mouse, la tarjeta o el foco del radio resaltan al mismo personaje · verif: entrar y salir del personaje y de la tarjeta en `/registro` vuelve al reposo; el tabulador no se detiene en la imagen · spec: specs/escenario-roles.md
- [ ] T-054 Cruzar a la pose elegida · depende: T-053 · hecho: cambiar el radio cruza la imagen y rebota una vez; al cargar, Cliente ya está elegido y no rebota · verif: recargar `/registro` sin rebote; pasar de Cliente a Productor y volver; con movimiento reducido el cambio es instantáneo · spec: specs/escenario-roles.md
- [ ] T-055 Acompañar el inicio de sesión · depende: T-054 · hecho: los dos reposan, y un acierto de cliente o productor celebra unos 900 ms antes de entrar; un administrador entra al momento · verif: login correcto, login de administrador y login fallido en `/iniciar-sesion`; el botón no se envía dos veces durante la espera · spec: specs/escenario-roles.md
- [ ] T-056 Cerrar la revisión del escenario · depende: T-055 · hecho: solo se animan transform y opacity, las animaciones infinitas se pausan con la pestaña oculta y el formulario sigue usable con teclado · verif: 360, 768, 1024 y 1440 px sin desborde; consola sin avisos de hidratación; `npm run test:integration` con `B7_BROWSER=Edge` sale 0 · spec: specs/escenario-roles.md
