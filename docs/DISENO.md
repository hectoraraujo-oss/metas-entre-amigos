# Diseño

## La idea
Oscuro, plano y gordo, con personajes que te echan porras. Se debe sentir como juego, no como lista de pendientes.

Los bosquejos aprobados están en [bosquejo/](bosquejo/) y se abren en el navegador. Son la referencia de look. Los datos son inventados y las fotos de muestra vienen de Wikimedia Commons, con su crédito. Donde el bosquejo y la app difieren, manda la app: el tutorial, los límites de la racha de todos y el final de Entrada cambiaron después.

## Personajes
Guitarra, Lápiz, Pesa, Reloj y Libro. Son objetos con vida y diseño original.
- Son del universo de la app. **Nadie crea ni elige uno.**
- Su meta es ayudarte a cumplir las tuyas.
- Salen en estampas, avisos, cartas, celebraciones y cuando la racha está en peligro. Ahí van los cinco, tristes.
- Ánimos: despierto, feliz, triste, dormido y con giribilla.
- Los dibujos están en `src/ui/dibujos.json`.

## Personas
En ranking y tareas va la foto real de cada quien, con brazos y piernas. Si no ha puesto foto, va su inicial. Cada persona tiene un color fijo dentro del grupo.

## Color y letra
- Fondo `#17171a`, panel `#26262b`, texto `#fbfaf5`.
- Amarillo `#ffd21f` para la acción principal. Rosa `#ff6fa8` para lo que está en peligro. Verde `#3fd67c` para una salida. Rojo `#ff5a4d` para los ataques.
- Letra: Bricolage Grotesque, muy gorda en títulos.
- Los valores viven en `src/ui/base.css`.

## Cómo habla
- Español de México, de amigos. Frases cortas.
- **Con carrilla entre amigos, nunca contra quien falla.** "Ni modo. Aquí seguimos para la que viene."
- Sin asumir el género de nadie. "Caro acaba de regresar", no "la atacaron".
- Sin guiones largos, sin emojis y sin palabras corporativas.
- Los botones dicen lo que diría la persona: "Le entro", "Me rajo", "No me convence, que suba otra".

## Reglas de pantalla
1. Lo que hay que hacer hoy va primero.
2. Una regla se explica una vez, justo antes de usarla. No vive en la pantalla diaria.
3. Quien falla ve una salida, no un regaño.
4. Funciona desde 320 px, con botones de 44 px o más, teclado y lector de pantalla.
5. Las animaciones se apagan si el celular pide menos movimiento.
