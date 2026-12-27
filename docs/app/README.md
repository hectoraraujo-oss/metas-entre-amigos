# De web a app

Cómo pasar esta web a una app de iPhone y Android. Datos consultados el 2026-12-26. **[P]** es propuesta de Claude, pendiente del sí de Hector.

| Documento | Para qué |
|---|---|
| Este | La ruta, por qué y qué se reusa |
| [PLAN.md](PLAN.md) | Las etapas, con su puerta de salida y la lista de pantallas |
| [HERRAMIENTAS.md](HERRAMIENTAS.md) | Qué se instala en Windows, cómo se revisa y cómo se prueba |
| [TIENDAS.md](TIENDAS.md) | Cuentas, costos y lo que falta para que Apple y Google la acepten |

## La ruta [P]
**Expo, por partes.** El primer día la web de hoy corre dentro de una app. Después se rehace en nativo cada pantalla que lo valga, una por una, y la app sirve todo el tiempo.

| Opción | A favor | En contra |
|---|---|---|
| **Expo, por partes** | Reusa todo desde el inicio. Compila iPhone en la nube, sin Mac. Cámara, avisos y vibración nativos | Más piezas que aprender. Rehacer pantallas toma trabajo |
| Capacitor | Es la que menos código cambia | Compilar iPhone pide macOS o pagar otra nube. Se queda como web adentro, y Apple puede rechazar algo que parezca un sitio empacado |
| Reescribir todo en nativo | El mejor resultado final | Meses sin nada usable. Es como se mueren los proyectos |
| Quedarse en web instalable | Ya existe y no cuesta | No está en las tiendas y se instala a mano |

## Qué se reusa

| Parte | Qué pasa |
|---|---|
| Base de datos y reglas (`supabase/`) | **Se queda igual.** La web y la app usan la misma, y un grupo puede mezclar las dos |
| Pruebas de reglas (`tests/`) | Igual |
| Contrato y cuentas (`tipos.ts`, `cuentas.ts`, fechas) | Se comparten casi sin cambio |
| Conexión (`nube.ts`) | Cambian dónde se guarda la sesión y cómo se sube la foto |
| Dibujos (`dibujos.json`) | Sirven, pintados con `react-native-svg` |
| Pantallas y estilos | Primero corren tal cual. En nativo se vuelven a escribir |
| Modo de prueba (`demo.ts`) | Se queda en la web. En la app se prueba contra una base de prueba |

## Cómo queda armada
```
metas-entre-amigos/
├── supabase/     reglas, compartidas
├── src/          la web, que sigue viva
└── movil/        la app Expo
    ├── app/          rutas nativas
    ├── web/          la web de hoy, dentro de la app
    └── componentes/  piezas nativas
```

Mientras una pantalla no sea nativa, vive en **una sola vista web** que carga la app completa. Una vista web por pestaña sería pesada. Lo nativo le llega a la web como funciones:

| La web pide | Lo hace el celular con |
|---|---|
| Tomar o elegir foto, achicarla y subirla | `expo-image-picker`, `expo-image-manipulator` y Supabase desde el lado nativo |
| Guardar la sesión | `AsyncStorage`, como en la guía de Supabase para React Native |
| Permiso y token de avisos | `expo-notifications` |
| Vibrar al validar o ganar | `expo-haptics` |
| Compartir la invitación | La hoja de compartir del sistema |

La foto se sube del lado nativo porque entre la web y el celular solo pasan textos y datos simples, no archivos.

## Lo que cambia de fondo: los avisos
Hoy `juego.al_dia()` corre cuando alguien abre la app. Si nadie la abre, nadie se entera de que una racha está en peligro. Para avisar hacen falta tres piezas nuevas en la base:

1. **Un reloj.** `pg_cron` que ponga al día a los grupos cada 15 minutos.
2. **Una lista de avisos por mandar,** que llenan las mismas reglas: te retaron, falta validar, tu racha está en peligro, ya hay condición, cerró el mes.
3. **Un mensajero.** Una función de Supabase que los manda por Expo y borra los tokens que ya no sirven.

Reglas de los avisos:
- Nunca dicen quién cayó en la racha de todos.
- Cada quien apaga los tipos que no quiera.
- Máximo tres al día por persona, y ninguno entre 10 de la noche y 8 de la mañana. **[P]**

## Riesgos
- **Que las reglas cambien a media migración.** Cambiarlas en web toma minutos. Por eso primero juega el grupo.
- **Que se sienta web.** Se decide en la etapa 2, con el celular en la mano.
- **Que se vuelva eterno.** Cada etapa termina en algo instalable, y las pantallas que funcionen bien en web se quedan en web.

## Fuentes
[Expo SDK 58](https://docs.expo.dev/versions/latest/), [de web a nativo con Expo](https://expo.dev/blog/from-web-to-native-with-react), [Capacitor](https://capacitorjs.com/docs/getting-started/environment-setup), [avisos de Expo](https://docs.expo.dev/push-notifications/what-you-need-to-know/), [Supabase en React Native](https://supabase.com/docs/guides/auth/quickstarts/react-native) y [tareas programadas en Supabase](https://supabase.com/docs/guides/functions/schedule-functions). Todas consultadas en 2026.
