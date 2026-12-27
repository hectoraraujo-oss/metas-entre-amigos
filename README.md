# Metas entre amigos

Cada quien pone su meta, sube una foto cuando la cumple y el grupo la valida. Rachas, cartas y retos hacen que se sienta como juego.

App web instalable, para iPhone y Android. El nombre es provisional.

**Abrirla:** https://hectoraraujo-oss.github.io/metas-entre-amigos/ (base de prueba, los datos se pueden borrar)

## Préndela

Hace falta Node 24.

```
npm ci
npm run dev
```

Abre http://localhost:5188. Sin archivo `.env` entra en **modo de prueba**: cinco personas inventadas, las reglas reales y un botón para cambiar de persona o adelantar días. Usa una sola pestaña, porque dos traban la base de prueba.

| Comando | Para qué |
|---|---|
| `npm test` | Prueba las reglas del juego con el SQL real |
| `npm run prueba:nube` | Prueba permisos y fotos contra la base de prueba en línea |
| `npm run lint` | Revisa el código |
| `npm run build` | Revisa tipos y arma la versión para publicar |

## Qué leer

| Si vas a | Lee |
|---|---|
| Entender qué es y para quién | [docs/PRODUCTO.md](docs/PRODUCTO.md) |
| Saber cómo se juega, con números | [docs/REGLAS.md](docs/REGLAS.md) |
| Cuestionar o cambiar algo | [docs/DECISIONES.md](docs/DECISIONES.md) |
| Tocar código o base de datos | [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) |
| Diseñar o escribir textos | [docs/DISENO.md](docs/DISENO.md) |
| Construir una pantalla | [docs/PANTALLAS.md](docs/PANTALLAS.md) |
| Ponerla en línea | [docs/ENCENDER.md](docs/ENCENDER.md) |
| Pasarla a app de iPhone y Android | [docs/app/](docs/app/README.md) |
| Saber en qué va | [PROGRESO.md](PROGRESO.md) |

`CLAUDE.md` son las instrucciones para trabajarla con Claude Code.
