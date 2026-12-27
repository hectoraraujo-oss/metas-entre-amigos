# Cómo se arma una pantalla

Cada pantalla pasa de bosquejo aprobado (HTML con datos inventados) a React con datos reales.

**Bosquejos:** [bosquejo/](bosquejo/). Son la referencia de look, textos y animaciones, menos los controles de "ver el bosquejo", los pies de página y los créditos. El tono y los personajes están en [DISENO.md](DISENO.md).
**Reglas del juego:** [REGLAS.md](REGLAS.md), y la verdad final es `supabase/migrations/0001_juego.sql`. Si el bosquejo y el SQL chocan, gana el SQL.

## Qué usar
- `src/api/tipos.ts`: el estado y las acciones, con sus argumentos.
- `src/juego.tsx`: `useJuego()` da `{ e, yo, haz, manda, cambiaAvatar, toast }` y ayudas de fechas, nombres y semanas. `haz` ya enseña los errores y refresca.
- `src/ui/piezas.tsx`: `Bug`, `LosCinco`, `Av`, `Fig`, `Imagen`, `Hoja`, `Fiesta`, `Boton`, `SubirFoto`, `Monedas`.
- `src/ui/base.css`: estilos comunes (`.app`, `.btn`, `.quiet`, `.chips`, `.inp`, `.top`, `.coins`, `.bubble`, `.link`, `.pic`, `.st`...). Colores por persona: clase `c0` a `c11`, que da `--c`, `--cd` y `--ch`.
- `src/ruta.ts`: `ir('racha', id)` y ligas `href="#hoy"`.

## Reglas
1. Cada pantalla vive en `src/screens/Nombre.tsx` y `src/screens/Nombre.css`. Si hace falta partirla, en `src/screens/nombre/*.tsx`. Lo que usan varias va en `src/ui/piezas.tsx` o `src/juego.tsx`, y al cambiarlo se revisan todas.
2. El CSS va anidado bajo una clase propia (`.s-hoy { ... }`) para no chocar con otras pantallas. Importa tu CSS desde tu TSX. Los `@keyframes` llevan prefijo de tu pantalla.
3. Datos reales siempre. Nada de nombres, números o resultados inventados. Contempla: grupo de una sola persona, grupo de 12, sin fotos, sin metas de un tipo, nombres largos, foto borrada, algo en espera, y que otra persona haya cambiado el estado entre un refresco y otro.
4. Los personajes (guitarra, lápiz, pesa, reloj, libro) no son de nadie. En ranking y tareas va la foto de la persona (`Av`, `Fig`).
5. Textos en español de México, frases cortas, de amigos. Sin guiones largos, sin emojis y sin asumir el género de nadie ("Caro acaba de regresar", nunca "la atacaron").
6. Cabe desde 320 px de ancho. Botones de 44 px o más. Todo se puede usar con teclado y lector de pantalla. Nada de `alert`.
7. Funciona igual en iPhone (Safari 16 o más) y Android. No uses nada que Safari 16 no tenga. Cuidado con `100vh`: usa `100dvh`.
8. No cambies estado durante el render ni guardes copias del estado del servidor. Deriva de `e`.
9. No agregues paquetes sin necesidad: la app instalada pesa menos de 1 MB. Prueba en 375 y 320 px, con una sola pestaña del modo de prueba.
10. Antes de terminar: `npx tsc -b` sin errores en tus archivos y `npx eslint src/screens/TuPantalla.tsx` limpio.
