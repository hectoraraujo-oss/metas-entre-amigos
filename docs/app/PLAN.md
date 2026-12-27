# Plan de la app

Cada etapa termina en algo que se abre en un celular. No se pasa a la siguiente sin cruzar su puerta.

## Etapa 0. Que el juego funcione
Todavía es la web, y casi todo sirve también para la app.
- [ ] Hector corrige el modo de prueba.
- [x] Base de prueba en Supabase, comprobada (2026-12-26).
- [ ] Publicar la web, con [ENCENDER.md](../ENCENDER.md).
- [ ] Base limpia para el grupo.
- [ ] Una foto subida, validada y borrada entre un iPhone y un Android reales.
- [ ] El grupo juega al menos dos semanas. **[P]**

**Puerta:** la gente sube fotos sin que Hector la empuje, y las reglas llevan una semana sin cambiar.

**Se puede adelantar:** la etapa 1, en cuanto exista la base. No hace falta esperar las dos semanas para saber si el armado sirve.

## Etapa 1. El ensayo
Un proyecto Expo con la web adentro, solo en el emulador de Android. Es para descubrir problemas, no para enseñarse.
- [ ] Herramientas listas, con [HERRAMIENTAS.md](HERRAMIENTAS.md).
- [ ] Crear `movil/` y ver que comparta código con `src/`.
- [ ] La web completa en una sola vista web, contra una base de prueba.
- [ ] Entrar, cerrar la app a la fuerza, abrirla y seguir dentro.
- [ ] Subir una foto desde el lado nativo.

**Lo que hay que comprobar aquí, porque puede fallar:**
- Que la sesión y lo guardado en `localStorage` sobrevivan al cerrar.
- Que exista `crypto.randomUUID` dentro de la vista web. Si no, el nombre de la foto se crea del lado nativo.
- Que las hojas (`<dialog>`), el teclado y el botón de atrás de Android se porten bien.
- Que la letra y las animaciones carguen sin internet.

**Puerta:** el recorrido completo pasa en el emulador. Si no pasa en una semana de trabajo, se revisa la ruta antes de seguir. **[P]**

## Etapa 2. En tu celular
- [ ] Cuenta de Expo. Para iPhone, también la de Apple.
- [ ] Versión instalable en el Android y el iPhone de prueba.
- [ ] Ícono, pantalla de arranque y espacio de la cámara y la barra.
- [ ] Cámara, vibración y compartir nativos.
- [ ] Entrar con la llave personal a una partida que empezó en web.

**Puerta:** Hector la usa una semana en lugar de la web y anota qué se siente mal. Esa lista ordena la etapa 4.

## Etapa 3. Avisos
- [ ] Migración `0003`: tokens, preferencias y lista de avisos por mandar, con sus pruebas.
- [ ] `pg_cron` y la función que los manda.
- [ ] Pedir el permiso después de la primera foto, no al abrir. **[P]**
- [ ] Al tocar un aviso, abre la pantalla correcta.
- [ ] Prueba de que ninguno revela quién cayó.

**Puerta:** un reto y una racha en peligro llegan a los dos celulares con la app cerrada.

## Etapa 4. Pantallas nativas
Una por vez. Se rehace pensando en el celular, no copiando la web.

| Orden | Pantalla | Qué se gana | Decisión [P] |
|---|---|---|---|
| 1 | Barra de pestañas | Es lo primero que delata a una web | Nativa |
| 2 | Hoy, con subir y validar | Se usa diario. Cámara directa y estampa con vibración | Nativa |
| 3 | Racha en peligro | Llega desde un aviso y es el momento emocional | Nativa |
| 4 | Cartas y paquete | Abrirlo con el dedo es el mejor juguete de la app | Nativa |
| 5 | Retos | Llega desde un aviso | Nativa |
| 6 | Resumen | Mosaico de fotos fluido | Nativa si se siente lento |
| 7 | Entrada | Se ve una vez, pero es la primera impresión | Nativa antes de tiendas |
| 8 | Tutorial | Se ve una vez | Web |
| 9 | Cierre del mes | Se ve una vez al mes | Web |
| 10 | Racha de todos | Un toque al día | Web |
| 11 | Ajustes | Poco uso | Web |

Una pantalla está lista cuando:
- [ ] Hace lo mismo que la web, con las mismas palabras.
- [ ] Usa las reglas de la base, sin recalcular nada.
- [ ] Funciona con letra grande, lector de pantalla y menos movimiento.
- [ ] Tiene su recorrido en Maestro.
- [ ] Se vio en un iPhone y un Android reales.

**Puerta:** las primeras cinco listas y nadie del grupo pide regresar a la web.

## Etapa 5. Tiendas
Lista completa en [TIENDAS.md](TIENDAS.md).
- [ ] Nombre definitivo. El identificador de la app ya no se cambia después de publicar.
- [ ] Reportar, bloquear, términos y aviso de privacidad.
- [ ] TestFlight y prueba cerrada de Google.
- [ ] Revisión y publicación.

**Puerta:** la aprueban las dos.

## Qué depende de Hector

| Cuándo | Qué |
|---|---|
| Etapa 0 | Abrir Supabase y GitHub |
| Etapa 2 | Abrir Expo y decidir si paga Apple |
| Etapa 4 | Dar el visto bueno a cada pantalla en su celular |
| Etapa 5 | Nombre, cuentas de tienda, textos legales y publicar |
