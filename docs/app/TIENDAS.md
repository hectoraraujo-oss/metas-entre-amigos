# Tiendas

Consultado el 2026-12-26. Las reglas cambian: se vuelve a revisar antes de enviar. No es asesoría legal.

## Cuentas y costos

| Cuenta | Costo | Cuándo hace falta |
|---|---|---|
| Expo | Gratis, hasta 15 compilaciones de Android y 15 de iPhone | Etapa 2 |
| Apple Developer | US$99 al año | **Desde la etapa 2,** para instalarla en un iPhone y para los avisos |
| Google Play | US$25, una vez | Etapa 5. En Android se instala directo antes de eso |
| Supabase | Gratis para empezar | Etapa 0 |

La página de Expo no aclara si las 15 son por mes. Se confirma al abrir la cuenta.

## Cómo llega a tus amigos antes de publicarla
- **iPhone, TestFlight.** Hasta 100 personas del equipo sin revisión, o hasta 10,000 invitadas con una revisión previa.
- **Android.** Un archivo instalable por link, o la prueba interna de Google Play.

**Ojo con Google.** Una cuenta personal creada después del 13 de noviembre de 2023 necesita una prueba cerrada con al menos **12 personas durante 14 días seguidos** antes de publicar. Con los cinco del grupo no alcanza.

## Lo que falta en la app
Las dos tiendas piden protecciones cuando la gente sube contenido, aunque el grupo sea privado.

| Piden | Hoy | Falta |
|---|---|---|
| Reportar contenido y personas | No hay | Botón de reportar en cada foto, mensaje y perfil, y alguien que lo atienda |
| Bloquear a una persona | Solo sacarla del grupo por votos | Que una sola persona pueda dejar de ver y de recibir cosas de otra |
| Filtrar contenido inapropiado (Apple) | No hay | Un filtro antes de publicar. Definir cuál |
| Aceptar términos antes de subir algo (Google) | No hay | Términos cortos que digan qué no se permite, en Entrada |
| Contacto del desarrollador (Apple) | No hay | Un correo del proyecto, que no sea personal |
| Borrar la cuenta desde la app (Apple) | **Ya está,** en Ajustes | Nada |
| Aviso de privacidad | Una frase en Entrada | Página pública y las declaraciones de datos de cada tienda |

**Bloquear choca con el juego.** Si bloqueas a alguien de tu grupo, ¿quién valida, quién vota, sale en el ranking? Hay que decidirlo antes de construirlo.

## Los paquetes de cartas
Hoy se compran con monedas que solo se ganan jugando. Si algún día se venden monedas o paquetes con dinero:
- El cobro pasa por el sistema de cada tienda, que se queda una comisión.
- Hay que decir qué probabilidad tiene cada carta antes de comprar.

Si la app va a ser negocio, conviene pensarlo desde ahora. Cobrar por ventajas también cambia si el juego se siente justo.

## Que no parezca una web empacada
Apple pide que una app sea más que un sitio dentro de una ventana. Por eso, antes de enviarla, deben ser nativas la barra, Hoy, la cámara y los avisos.

## Requisitos técnicos
- **Apple:** compilada con Xcode 26 o más y el SDK de iOS 26. Expo lo resuelve en la nube.
- **Google:** apuntar a Android 16 (API 36) o más. Expo 58 ya apunta a 36.

## Antes de enviar
- [ ] Nombre definitivo, revisado en las dos tiendas y como marca
- [ ] Identificador de la app. No se cambia después
- [ ] Ícono y capturas con datos inventados, nunca fotos del grupo
- [ ] Descripción corta y larga
- [ ] Clasificación de edad
- [ ] Aviso de privacidad y términos en una página pública
- [ ] Declaraciones de datos: fotos, nombre y mensajes
- [ ] Un grupo de prueba con código y llave, para que quien revisa pueda entrar y ver el juego andando
- [ ] Quién atiende los reportes y en cuánto tiempo
- [ ] Letra, dibujos y fotos con licencia para usarse

## Fuentes
[Reglas de Apple](https://developer.apple.com/app-store/review/guidelines/), [programa de Apple](https://developer.apple.com/programs/), [TestFlight](https://developer.apple.com/testflight/), [requisitos de Apple](https://developer.apple.com/news/upcoming-requirements/), [cuenta de Google Play](https://support.google.com/googleplay/android-developer/answer/6112435), [prueba con 12 personas](https://support.google.com/googleplay/android-developer/answer/14151465), [contenido de usuarios en Google](https://support.google.com/googleplay/android-developer/answer/9876937), [versión de Android](https://developer.android.com/google/play/requirements/target-sdk) y [precios de Expo](https://expo.dev/pricing). Todas consultadas en 2026.

La parte de Apple sobre sitios empacados, borrar cuenta y probabilidades se leyó en resumen. Hay que releer el texto completo antes de enviar.
