# Progreso

Última actualización: 2026-12-26.

## Qué está vivo
La app completa corre en la compu de Hector en modo de prueba, con las ocho pantallas del bosquejo, Ajustes y la entrada. Las cuatro entregas del plan (foto, semana, cartas, retos) están construidas. No hay cuentas, base en línea ni sitio publicado. El código está en git, solo en la compu de Hector.

Tutorial de nueve pasos después del registro (`src/screens/Tutorial.tsx`). Si cambia una regla que explica, se cambia también ahí.

## Comprobado
- 60 pruebas de las reglas con el SQL real, incluida una simulación de cinco semanas con tres azares distintos.
- Recorrido en navegador a 375 y 320 px con cinco personas inventadas: entrar, subir, validar, paquete, ataque, reto, rescate, racha de todos, cierre del mes, sacar a alguien y borrarse.
- Revisión independiente de seguridad y reglas. Catorce hallazgos corregidos (`tests/auditoria.test.ts`). Uno se dejó: los siete días limpios no tienen que ser seguidos, para no castigar a quien no contesta.

## Sin comprobar
- Un iPhone o un Android de verdad.
- Supabase de verdad: `0002_fotos.sql`, los permisos del almacén y el registro anónimo nunca han corrido fuera de esta compu. Lo primero al encenderla es subir una foto, validarla y borrarla.
- La actualización automática con la app instalada.

## Qué sigue
1. Hector juega el modo de prueba y corrige.
2. Encenderla: `docs/ENCENDER.md`. Las cuentas las abre él.
3. Prueba en un iPhone y un Android antes de invitar al grupo.

## Pendientes conocidos
- No hay notificaciones. Uno se entera al abrir la app.
- Quien necesita ayuda en el cierre del mes ve su propia versión, sin aprobar por Hector.
- El modo de prueba deja un error de PGlite en la consola al abrir (`errno 44`). No afecta el juego.
