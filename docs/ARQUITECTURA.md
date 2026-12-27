# Arquitectura

## En corto
- **App:** React, TypeScript y Vite. Se instala como PWA y sale como archivos estáticos.
- **Base:** Supabase (Postgres, sesiones anónimas y almacén de fotos).
- **Las reglas viven en SQL.** La app pinta lo que regresa `estado()` y llama acciones. No calcula rachas ni monedas.
- **No hay servidor propio ni tareas programadas.**

## Mapa

| Ruta | Qué hay |
|---|---|
| `supabase/migrations/0001_juego.sql` | Tablas, reglas y funciones públicas |
| `supabase/migrations/0002_fotos.sql` | Almacén privado de fotos y sus permisos |
| `src/api/tipos.ts` | El contrato: qué regresa `estado()` y qué recibe cada acción |
| `src/api/nube.ts` | Conexión con Supabase: sesión, acciones, fotos |
| `src/api/demo.ts` | La misma interfaz sobre PGlite, un Postgres en el navegador |
| `src/juego.tsx` | Estado compartido, `useJuego()` y cuentas de fechas |
| `src/ruta.ts` | Direcciones `#hoy`, `#cartas`, `#racha/ID` |
| `src/actualiza.ts` | Recarga la app cuando hay versión nueva, nunca a media foto |
| `src/screens/` | Una pantalla por archivo. Sus partes, en carpeta con el mismo nombre |
| `src/ui/` | Piezas, dibujos y estilos comunes |
| `tests/` | Reglas probadas con el SQL real. `juego.ts` arma grupos con reloj propio |

## Cómo viaja una acción
1. La pantalla llama `haz('validar', {...})`.
2. `nube` ejecuta la función `public.validar` en Postgres.
3. La función llama `juego.yo()`: identifica a la persona, bloquea al grupo para que dos toques no se pisen y corre `juego.al_dia()`.
4. `al_dia()` resuelve lo pendiente: fotos de 24 horas, semanas nuevas, rescates, retos vencidos. Por eso no hacen falta tareas programadas.
5. La app vuelve a pedir `estado()`. También lo pide cada 20 segundos mientras está a la vista.

Los errores del juego salen con código `P0001` y un mensaje listo para enseñarse. Cualquier otro error se enseña como falla general.

## Seguridad y privacidad
- Las tablas están en el esquema `juego`, que la API no expone. Tienen RLS y ningún permiso para la app.
- Solo se exponen funciones de `public`. Cada una revisa quién llama y se le quitan permisos a `anon`.
- Las fotos van en un almacén privado, en `grupo/persona/uuid.jpg`. Se abren con ligas que caducan en una hora y solo para gente del grupo.
- Antes de subir, la foto se achica y pierde ubicación y datos de cámara.
- La llave personal se guarda como hash. No se puede volver a enseñar.
- La llave `publishable` de Supabase puede ser pública. La `secret` y la `service_role` nunca van aquí.

## Cómo cambiar una regla
1. Escribe la prueba en `tests/`.
2. Cambia el SQL. **Antes de publicar** se edita `0001`. **Ya publicada**, va en una migración nueva (`0003_...sql`) y hay que sumarla en `src/api/demo.ts` y `tests/juego.ts`, que hoy solo cargan la `0001`.
3. Si cambia lo que regresa `estado()`, actualiza `tipos.ts`.
4. Actualiza [REGLAS.md](REGLAS.md), y `src/screens/Tutorial.tsx` si la explica.

## Cosas que muerden
- **iPhone:** lo guardado en Safari no pasa a la app instalada. Por eso se pide instalarla antes de registrarse.
- **Sesión sin red:** si no se pudo renovar, no significa que no exista. Tomarlo así haría perder la cuenta. Ver `sesion()` en `nube.ts`.
- **Respuesta perdida:** si falla la red al registrar una foto, pudo haberse guardado. No borres el archivo sin revisar.
- **Modo de prueba:** una sola pestaña. Al abrir deja en consola un `errno 44` de PGlite que no afecta.
- **`estado()` trae ocho semanas de fotos.** Con más grupos o más historia habrá que partirlo.

## Sin comprobar
Supabase real, teléfonos reales y la actualización con la app instalada. Ver [PROGRESO.md](../PROGRESO.md).
