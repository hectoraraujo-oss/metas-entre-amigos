# Herramientas

Para Windows 11. Versiones consultadas el 2026-12-26.

## Qué hace falta

| Herramienta | Para qué | Versión |
|---|---|---|
| Node | Correr Expo | 22.13 o más |
| Java (JDK) | Compilar Android y correr Maestro | **17** |
| Android Studio | SDK y emulador | La actual |
| Android SDK | Compilar | Plataforma 37 |
| Emulador | Probar sin celular | Imagen **con Google Play**, para que lleguen los avisos |
| Maestro | Pruebas de recorridos | La actual |
| mobile-mcp | Que Claude vea y toque el emulador | La actual |

Expo 58 trae React Native 0.88, React 19.3 y pide mínimo iOS 16.4 o Android 7. La web acepta desde Safari 16.0, así que un iPhone con 16.0 a 16.3 se queda en la web.

**En Windows no se puede:** correr el simulador de iPhone, compilar para iPhone ni probar iPhone con Maestro. Las versiones de iPhone se compilan en la nube de Expo y se prueban en un iPhone real.

## Revisar que quedó
Abre una terminal nueva y corre cada una:

```powershell
java -version
```
Debe decir 17.

```powershell
$env:JAVA_HOME; $env:ANDROID_HOME
```
Las dos deben tener una ruta. La de Android suele ser `C:\Users\TU-USUARIO\AppData\Local\Android\Sdk`.

```powershell
adb devices
```
Con el emulador prendido, sale en la lista como `device`.

```powershell
maestro --version
```

## Crear el proyecto (etapa 1)
```powershell
npx create-expo-app@latest movil
```
Revisa en `movil/package.json` que `expo` sea 58. Si crea otra, se actualiza antes de escribir nada.

Los paquetes de la app se agregan con `npx expo install`, no con `npm install`, para que las versiones cuadren.

Para verla en el emulador:
```powershell
npx expo run:android
```

**Expo Go no alcanza,** porque no trae avisos. Desde el inicio se usa una versión de desarrollo propia.

## Dos bases, nunca una
- **Prueba:** para el emulador y Maestro. Se puede borrar.
- **Real:** la del grupo. Ninguna prueba automática la toca.

La dirección y la llave `publishable` van en `movil/.env` como `EXPO_PUBLIC_...`. Todo lo que empieza así queda visible dentro de la app, por eso nunca va ahí una llave secreta.

Un proyecto gratuito de Supabase se pausa si pasa una semana con muy poca actividad. A la base real le importa: pausada, nadie puede jugar.

## Cómo se prueba

| Nivel | Qué cuida | Con qué |
|---|---|---|
| Reglas | Rachas, monedas, permisos | `npm test`, sin cambios |
| Recorridos | Que los caminos principales no se rompan | Maestro en el emulador |
| Ojos | Que se vea y se sienta bien | Claude con mobile-mcp, y Hector |
| Celular real | Cámara, avisos, señal mala | Un iPhone y un Android |

**Recorridos mínimos en `movil/.maestro/`:**
1. Crear grupo y pasar el tutorial.
2. Entrar con código.
3. Subir foto y que otra persona la valide.
4. Abrir un paquete.
5. Aceptar un reto y rajarse de otro.
6. Racha en peligro: proponer, aceptar y salvar.
7. Cerrar la app a la fuerza y seguir dentro.
8. Entrar con la llave desde otro aparato.
9. Salir y borrar todo.

Cada botón importante lleva `testID`, para que un cambio de texto no rompa la prueba.

**En celular real, siempre:** foto con cámara y con galería, modo avión a media subida, aviso con la app cerrada, letra al máximo y un iPhone chico.

## Fuentes
[Tabla de versiones de Expo](https://docs.expo.dev/versions/latest/), [preparar el ambiente](https://docs.expo.dev/get-started/set-up-your-environment/), [versiones de desarrollo](https://docs.expo.dev/develop/development-builds/introduction/), [avisos](https://docs.expo.dev/push-notifications/push-notifications-setup/), [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) y [pausa de Supabase](https://supabase.com/docs/guides/platform/free-project-pausing). Todas consultadas en 2026.
