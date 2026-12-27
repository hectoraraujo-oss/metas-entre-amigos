# Progreso

Última actualización: 2026-12-26.

## Qué está vivo
La app completa corre en la compu de Hector en modo de prueba, con las ocho pantallas del bosquejo, Ajustes y la entrada. Las cuatro entregas del plan (foto, semana, cartas, retos) están construidas. Desde el 2026-12-26 hay un proyecto de Supabase **de prueba** (plan gratis, Ohio) y la app de esta compu abre con él; con `?demo` al final de la dirección abre el modo de prueba. El sitio está en https://hectoraraujo-oss.github.io/metas-entre-amigos/ y usa esa misma base de prueba. Todavía no hay base para el grupo. El código está en GitHub, público. Cada cambio en `main` corre las pruebas y se publica solo.

Tutorial de nueve pasos después del registro (`src/screens/Tutorial.tsx`). Si cambia una regla que explica, se cambia también ahí.

## Comprobado
- 60 pruebas de las reglas con el SQL real, incluida una simulación de cinco semanas con tres azares distintos.
- Recorrido en navegador a 375 y 320 px con cinco personas inventadas: entrar, subir, validar, paquete, ataque, reto, rescate, racha de todos, cierre del mes, sacar a alguien y borrarse.
- Revisión independiente de seguridad y reglas. Catorce hallazgos corregidos (`tests/auditoria.test.ts`). Uno se dejó: los siete días limpios no tienen que ser seguidos, para no castigar a quien no contesta.

- Contra Supabase real: `npm run prueba:nube` juega con tres personas inventadas, revisa permisos y fotos, y borra lo suyo. 23 de 23. También a mano, con los botones de la app.

## Sin comprobar
- Un iPhone o un Android de verdad.
- La actualización automática con la app instalada.

## Qué sigue
1. Hector juega el modo de prueba y corrige.
2. Crear la base limpia para el grupo cuando pasen los celulares.
3. Prueba en un iPhone y un Android antes de invitar al grupo.
4. Pasar a app: plan en `docs/app/`. Todavía no empieza.

## Pendientes conocidos
- No hay notificaciones. Uno se entera al abrir la app.
- Quien necesita ayuda en el cierre del mes ve su propia versión, sin aprobar por Hector.
- El modo de prueba deja un error de PGlite en la consola al abrir (`errno 44`). No afecta el juego.
