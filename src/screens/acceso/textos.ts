import type { Bicho, Freno, Tipo } from '../../api/tipos'
import { enLista, plural } from '../../juego'

export const COMUNES = ['Hacer ejercicio', 'Comer sano', 'Leer', 'Ahorrar', 'Estudiar']
export const COPIA: Record<Tipo, { nombre: string; titulo: string; dice: string; campo: string; ejemplo: string; pruebas: string[] }> = {
  constancia: { nombre: 'Constancia', titulo: 'Tu meta de constancia', dice: 'Estas son las que más se repiten. ¿O traes otra?', campo: 'La tuya, en una frase corta', ejemplo: 'Meditar 10 minutos', pruebas: ['Mi reloj', 'El lugar', 'Lo que hice'] },
  largo: { nombre: 'Largo plazo', titulo: 'Tu meta de largo plazo', dice: 'Ponla grande. Luego la partimos para que quepa en un mes.', campo: '¿Qué quieres lograr?', ejemplo: 'Aprender a tocar la guitarra', pruebas: ['Captura de pantalla', 'Mis notas', 'Lo que terminé'] },
}
const PRUEBAS: Record<string, string[]> = { 'Hacer ejercicio': ['Mi reloj', 'El lugar', 'Yo sudando'], 'Comer sano': ['Mi plato', 'Mi súper'], Leer: ['La página en la que voy', 'Mi libro'], Ahorrar: ['Mi alcancía', 'Captura sin montos'], Estudiar: ['Mis apuntes', 'Mi pantalla'] }
export const pruebasDe = (t: Tipo, titulo: string) => (t === 'constancia' && Object.hasOwn(PRUEBAS, titulo) ? PRUEBAS[titulo] : COPIA[t].pruebas)
export const ETAPAS = [['cero', 'Voy de cero'], ['empece', 'Ya empecé'], ['deje', 'Lo empecé y lo dejé']] as const
export const FRENOS: [Freno, string][] = [['tiempo', 'Me falta tiempo'], ['olvido', 'Se me olvida'], ['suelto', 'Empiezo fuerte y lo suelto'], ['perfecto', 'Quiero que salga perfecto'], ['solo', 'Me cuesta hacerlo por mi cuenta']]

export const dias = (n: number) => plural(n, 'día', 'días')
export const diceHoy = (n: number) => (n === 0 ? 'De cero se vale. Todos empezamos ahí.' : n <= 3 ? 'Ya traes algo. De ahí le subimos.' : 'Vas bien. Entonces se trata de no soltarlo.')
export const diceConfianza = (n: number) => (n <= 4 ? 'Gracias por decirlo. Le bajamos a la meta y te subimos el apoyo.' : n <= 7 ? 'Suena honesto. Con eso armamos.' : 'Así me gusta. Te voy a tomar la palabra.')
export const diceDias = (n: number, hoy: number, sugeridos: number) =>
  n < hoy ? `Hoy ya haces ${dias(hoy)}. ¿Seguro que quieres bajarle?`
    : n <= 5 && n === sugeridos ? (hoy ? `Hoy haces ${dias(hoy)}. Yo pondría ${n} y de ahí subimos.` : `Vienes de cero. Yo empezaría con ${n}.`)
      : n <= 2 ? 'Empezar chico se vale. Luego subes.' : n <= 5 ? 'Buen plan. Te deja días para respirar.' : n === 6 ? 'Te queda un solo día de margen. ¿Seguro?' : 'Con 7 no puedes fallar ni una vez. ¿Y si le bajas a 5?'
export const diceChica = (confianza: number) => (confianza <= 4 ? 'Vamos con algo muy chico. Que te tome 15 minutos.' : 'Un pedacito. Si cabe en una foto, está bien.')
/** La primera semana solo pide los días que quedan, contando hoy. */
export const primeraSemana = (n: number, quedan: number) =>
  n > quedan ? `A esta semana ${quedan === 1 ? 'le queda 1 día, así que solo te pide 1' : `le quedan ${quedan} días, así que solo te pide ${quedan}`}. Desde el lunes van los ${n}.` : ''

/** "Beto, Lalo, Dani y 8 más" */
export const quienes = (n: string[]) => (n.length <= 4 ? enLista(n) : `${n.slice(0, 3).join(', ')} y ${n.length - 3} más`)
export const ayudas = (frenos: Freno[], gente: string[]) => {
  const todas: [Freno, Bicho, string][] = [
    ['tiempo', 'reloj', 'Tu plan cabe en tu semana. No tienes que hacerlo diario para que cuente.'],
    ['olvido', 'lapiz', 'En Hoy te dejo apuntado lo que te falta.'],
    ['suelto', 'pesa', 'Si se te cae la racha, el grupo te pone una condición para salvarla.'],
    ['perfecto', 'guitarra', 'Súbelo aunque esté feo. Aquí cuenta que lo hiciste.'],
    ['solo', 'libro', !gente.length ? 'Invita a tus amigos. Vas a ver su avance y el grupo va a ver el tuyo.' : `Vas a ver avanzar a ${quienes(gente)}. Y ${gente.length === 1 ? gente[0] : 'el grupo'} a ti.`],
  ]
  return todas.filter(([f]) => frenos.includes(f))
}
