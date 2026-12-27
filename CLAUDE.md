# CLAUDE.md: Metas entre amigos

App web instalable (iPhone y Android). Un grupo de amigos pone metas, sube fotos como prueba y cuida sus rachas. De Hector.

## Arranca así
1. Lee `PROGRESO.md`: qué está vivo y qué sigue.
2. Qué es: `docs/PRODUCTO.md`. Cómo se juega: `docs/REGLAS.md`. Por qué: `docs/DECISIONES.md`. Lo que va en la app se documenta aquí, no en otro lado.
3. Si tocas código: `docs/ARQUITECTURA.md`. Una pantalla: `docs/PANTALLAS.md` y `docs/DISENO.md`. Para publicarla: `docs/ENCENDER.md`. Para pasarla a app: `docs/app/README.md`, y no se salta etapas.

## Cómo está hecha
- **Las reglas viven en la base**, en `supabase/migrations/0001_juego.sql`. La app solo pinta `estado()` y llama acciones. Así nadie hace trampa desde su celular.
- Las tablas están en el esquema `juego`, que la API no expone. Lo público son las funciones de `public`, y cada una revisa quién llama.
- `juego.al_dia()` pone el juego al corriente cada vez que alguien entra. No hay tareas programadas.
- **Modo de prueba:** el mismo SQL corre en el navegador con PGlite (`src/api/demo.ts`). Se abre solo si no hay `.env`, o con `?demo`. No abras dos pestañas en modo de prueba.
- Hora de México siempre. Semanas de lunes a domingo, meses de cuatro semanas.

## Reglas que no se rompen
1. Ningún ataque puede acabar una racha.
2. La racha de todos nunca dice quién cayó.
3. Toda regla del juego lleva prueba en `tests/` y su renglón en `docs/REGLAS.md`.
4. Nada de datos personales ni llaves en el repositorio.
5. Ya publicada, un cambio a la base va en una migración nueva (`0003_...sql`). No edites las anteriores. Hay que sumarla en `src/api/demo.ts` y `tests/juego.ts`.
6. Hector no programa. Explícale qué se ve y qué hace. Español directo, sin guiones largos, sin emojis.
7. Publicar, crear cuentas y tocar la base real requieren su sí.

## Comandos
`npm run dev` (http://localhost:5188), `npm test`, `npm run lint`, `npm run build`
