# Cómo encenderla para tus amigos

La app ya corre completa en tu compu en modo de prueba. Para que cinco celulares compartan el mismo grupo faltan dos cuentas: la base de datos y el sitio. Los pasos que piden contraseña o crear algo a tu nombre son tuyos.

## 1. La base de datos (Supabase)
1. Entra a supabase.com, crea tu cuenta y un proyecto nuevo. El plan gratis alcanza para la prueba. Escoge la región más cercana, en Estados Unidos.
2. En **Authentication, Sign In / Providers** prende **Allow anonymous sign-ins**. Es lo que deja entrar a tus amigos sin correo ni contraseña.
3. En **SQL Editor** pega y corre, en este orden (Supabase avisa que borra cosas y que falta RLS; escoge **Run and enable RLS**), `supabase/migrations/0001_juego.sql` y `supabase/migrations/0002_fotos.sql`.
4. En **Project Settings, API Keys** copia la dirección del proyecto y la llave **publishable** (o `anon`). Nunca uses la `secret` ni `service_role`: esas saltan todos los permisos.

## 2. Probarla en tu compu con la base real
Crea un archivo `.env` con lo que copiaste y corre `npm run dev`:
```
VITE_SUPABASE_URL=https://....supabase.co
VITE_SUPABASE_KEY=sb_publishable_...
```
Para comprobar que la base quedó bien, corre `npm run prueba:nube`. Juega con gente inventada y borra lo suyo, menos los registros anónimos, que se quedan en Authentication, Users. **Úsalo solo en un proyecto de prueba.** El del grupo es otro proyecto, limpio.

Con `?demo` al final de la dirección sigue abriendo el modo de prueba.

## 3. El sitio (GitHub Pages, como Habit Dating Sim)
1. Crea un repositorio, por ejemplo `metas`. El código queda público; no trae datos de nadie ni llaves secretas.
2. En **Settings, Secrets and variables, Actions, Variables** agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
3. En **Settings, Pages** escoge **GitHub Actions**.
4. Sube el código a `main`. Se prueba y se publica solo.

## 4. Antes de invitar
Entra desde un iPhone y un Android, sube una foto, valídala desde el otro y borra una. Es lo único que no se pudo probar sin tus cuentas.

## 5. Invitar
Entra tú primero, crea el grupo y usa el botón **Invitar**. En iPhone la app les pide agregarla a la pantalla de inicio **antes** de registrarse, porque lo que se guarda en Safari no pasa a la app instalada.

Cada quien recibe una **llave personal** al entrar. Es la única forma de volver a entrar desde otro celular. Que le tomen captura. Si alguien pierde su celular, en Ajustes saca otra llave y el aparato viejo deja de entrar.

Quien tenga el código puede entrar y ver las fotos. Si se filtra, en Ajustes lo cambias. Para sacar a alguien se necesitan los votos de más de la mitad de los demás.

## Qué se guarda
Nombre, metas, fotos y lo que pasa en el juego. Las fotos son privadas: solo las abre alguien del mismo grupo, con ligas que caducan en una hora, y antes de subir se les quita la ubicación. En Ajustes cada quien puede borrarse con todo y fotos.
