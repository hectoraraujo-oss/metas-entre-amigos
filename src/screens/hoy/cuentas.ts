// Cuentas que solo usan Hoy y Racha.
import type { Estado, Foto, Meta, Persona, Rescate, Semana } from '../../api/tipos'
import { enLista, faltaHoy, fotosDe, metaPrincipal, nombreDia, numDia, persona, plural, semanaDe, suma } from '../../juego'

const FECHA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' })
const RELOJ = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Mexico_City' })
/** "las 12 de la noche", "mañana a las 12 del día". Los plazos siempre caen a medianoche o a mediodía. */
export function plazo(e: Estado, iso: string) {
  const d = new Date(iso), dia = FECHA.format(d), noche = Number(RELOJ.format(d)) === 0
  const cual = noche ? suma(dia, -1) : dia
  return `${cual === e.hoy ? '' : cual === suma(e.hoy, 1) ? 'mañana a ' : `el ${nombreDia(cual)} a `}las 12 ${noche ? 'de la noche' : 'del día'}`
}
/** "ayer" o "domingo", para la foto de un día pasado que sigue abierto */
export const deCual = (e: Estado, dia: string) => (dia === suma(e.hoy, -1) ? 'ayer' : `el ${nombreDia(dia)}`)

export const cumplida = (e: Estado, m: Meta) => semanaDe(m, e.lunes)?.estado === 'cumplida'
/** Le falta la de hoy y todavía no completa su semana */
export const urge = (e: Estado, m: Meta) => faltaHoy(e, m) && !cumplida(e, m)

/** La foto que me regresaron y que todavía puedo reponer */
export function laRegresada(e: Estado, m: Meta): Foto | undefined {
  const desde = m.tipo === 'largo' ? e.lunes : e.hoy
  return e.fotos.find((f) => f.tipo === 'meta' && f.meta === m.id && f.estado === 'otra' && (f.dia === m.abierto?.dia || (f.dia >= desde && faltaHoy(e, m))))
}

export const unidad = (m: Meta | undefined, n: number) => (m?.tipo === 'largo' ? (n === 1 ? 'semana' : 'semanas') : n === 1 ? 'seguida' : 'seguidas')
export const van = (m: Meta | undefined, n: number) => (n === 1 ? 'Ya va la primera' : `Van ${n} ${unidad(m, n)}`)
export const nombreDe = (e: Estado, id: string | null) => persona(e, id)?.nombre ?? 'Alguien que ya no está'
/** "Beto, Lalo y 4 más" */
export const pocos = (x: string[], tope = 3) => (x.length <= tope ? enLista(x) : `${x.slice(0, tope - 1).join(', ')} y ${x.length - tope + 1} más`)

/** Quién la validó. Si nadie contestó en 24 horas, cuenta sola. */
export function quienValido(e: Estado, f: Foto) {
  if (f.quien) return f.quien === e.yo ? 'La validaste' : `La validó ${nombreDe(e, f.quien)}`
  return f.estampa ? 'La validó alguien que ya no está' : 'Nadie contestó en 24 horas y contó sola'
}
export const cuando = (e: Estado, f: Foto, hora: (iso: string) => string) => (f.dia === e.hoy ? hora(f.creado) : f.dia === suma(e.hoy, -1) ? 'la de ayer' : `la del ${nombreDia(f.dia)}`)

export function deQue(e: Estado, f: Foto) {
  if (f.tipo === 'rescate') return `Condición: ${e.rescates.find((r) => r.id === f.ref)?.condicion ?? 'salvar su racha'}`
  if (f.tipo === 'reto') return `Reto: ${e.retos.find((r) => r.id === f.ref)?.texto ?? 'ya no está'}`
  return persona(e, f.de)?.metas.find((m) => m.id === f.meta)?.titulo ?? 'Una meta que ya no está'
}

/** Entre cuántos días puedo dejar esta semana. Mismas reglas que poner_semana. */
export function limites(e: Estado, m: Meta, s: Semana) {
  const antes = fotosDe(e, m.id, e.lunes).filter((f) => f.dia < e.hoy).length
  return { min: e.hoy === e.lunes ? 1 : s.dias, max: Math.min(7, antes + 7 - numDia(e.hoy)) }
}
/** Metas mías a las que les falta confirmar la semana, de lunes a miércoles */
export function porPoner(e: Estado, yo: Persona) {
  if (numDia(e.hoy) > 2) return []
  return yo.metas.filter((m) => {
    const s = semanaDe(m, e.lunes)
    if (!s || s.estado !== 'abierta' || e.rescates.some((r) => r.meta === m.id && r.lunes === e.lunes)) return false
    if (m.tipo === 'largo') return !s.puesta || !s.chica
    const { min, max } = limites(e, m, s)
    return numDia(e.hoy) === 0 && !s.puesta && min <= max
  })
}

export const enPeligro = (r: Rescate) => r.estado !== 'salvado' && r.estado !== 'perdido'
/** Lo que falta para que cierre una votación */
export function cuantoFalta(e: Estado, hasta: string) {
  const min = Math.ceil((Date.parse(hasta) - Date.parse(e.ahora)) / 60_000)
  if (min <= 0) return 'Está por cerrar'
  if (min < 60) return min === 1 ? 'Queda 1 minuto' : `Quedan ${min} minutos`
  const h = Math.floor(min / 60), m = min % 60
  return `${h === 1 && !m ? 'Queda' : 'Quedan'} ${plural(h, 'hora', 'horas')}${m ? ` y ${m} min` : ''}`
}

/** Título y frase de arriba, según cómo voy hoy. */
export function titular(e: Estado, yo: Persona, racha: number): { h: string; s: string } {
  const m = metaPrincipal(yo)
  if (!m) return { h: 'Falta tu meta', s: 'Ponla en tu perfil para empezar.' }
  const solo = e.gente.length === 1
  const otra = yo.metas.find((x) => x.id !== m.id && urge(e, x))
  const cola = otra ? ` Te falta la foto de esta semana de ${otra.titulo}.` : ''
  if (urge(e, m)) {
    const ya = e.gente.filter((g) => g.id !== e.yo && e.fotos.some((f) => f.de === g.id && f.tipo === 'meta' && f.dia === e.hoy && f.estado !== 'otra')).map((g) => g.nombre)
    const quienes = ya.length === 1 ? `${ya[0]} ya subió la suya.` : ya.length ? `${pocos(ya)} ya subieron la suya.` : solo ? '' : 'Todavía nadie sube la de hoy.'
    const mia = m.tipo === 'largo' ? 'Te falta la foto de esta semana.' : semanaDe(m, e.lunes)?.estado === 'perdida' ? 'Esta semana ya no salió, pero tu foto empieza la racha nueva.' : solo ? 'La de hoy sigue pendiente.' : ''
    return { h: solo ? 'Falta tu foto' : 'Faltas tú', s: [quienes, mia].filter(Boolean).join(' ') + cola }
  }
  if (e.fotos.some((f) => f.de === e.yo && f.tipo === 'meta' && f.estado === 'espera')) return { h: 'Ya subiste', s: (solo ? 'Cuenta sola a las 24 horas.' : 'Falta que alguien la valide.') + cola }
  if (cumplida(e, m)) return { h: 'Ya cumpliste', s: (m.tipo === 'largo' ? 'Tu avance de esta semana ya contó.' : 'Completaste tu semana. Lo que subas de más también suma.') + cola }
  const f = e.fotos.find((x) => x.tipo === 'meta' && x.meta === m.id && x.dia === e.hoy && x.estado === 'vale')
  return { h: racha ? `${racha === 1 ? 'Va' : 'Van'} ${racha}` : 'Ya subiste', s: (f?.quien ? `${nombreDe(e, f.quien)} validó tu foto.` : 'Tu foto ya contó.') + cola }
}
