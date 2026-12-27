// Las cuentas del cierre. Todo sale del estado, nada se guarda.
import { DIAS, enLista, fotosDe, metaPrincipal, numDia, persona, plural } from '../../juego'
import type { Bicho, Carta, Cierre, Estado, Foto, Persona } from '../../api/tipos'

export const CARTAS: Record<Carta, string> = { salvar: 'Salvar racha', pausar: 'Pausar racha', extra: 'Tiempo extra', robo: 'Ratero', peso: 'Ponle peso', mordida: 'Mordida' }
export const SALVAN: Carta[] = ['salvar', 'pausar', 'extra']

const fDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' })
const fHora = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour: '2-digit', hourCycle: 'h23' })
const enMes = (c: Cierre, iso: string) => { const d = fDia.format(new Date(iso)); return d >= c.desde && d <= c.hasta }

export const fotosDelMes = (e: Estado, c: Cierre) => e.fotos.filter((f) => f.tipo === 'meta' && f.estado !== 'otra' && f.dia >= c.desde && f.dia <= c.hasta)

/** Hasta cinco para el abanico. Primero una de cada quien, para que salgan todos. */
export function abanico(fotos: Foto[]) {
  const hay = fotos.filter((f) => f.archivo)
  const primeras = hay.filter((f, i) => hay.findIndex((x) => x.de === f.de) === i)
  return [...primeras, ...hay.filter((f) => !primeras.includes(f))].slice(0, 5)
}

export interface Avance { p: Persona; hizo: number; plan: number; v: number }
/** Cada quien contra su plan. Una semana no cuenta más de lo que pedía. Quien entró después del mes no sale. */
export function avances(e: Estado, c: Cierre): Avance[] {
  return e.gente.map((p) => {
    let hizo = 0, plan = 0
    for (const m of p.metas) for (const s of m.semanas) {
      if (s.lunes < c.desde || s.lunes > c.hasta) continue
      plan += s.dias
      hizo += Math.min(s.dias, fotosDe(e, m.id, s.lunes).length)
    }
    return { p, hizo, plan, v: plan ? hizo / plan : 0 }
  }).filter((a) => a.plan > 0).sort((a, b) => b.v - a.v || b.hizo - a.hizo)
}

/** Quien va más abajo, si no llega a 60%. */
export const masFlojo = (a: Avance[]): Avance | undefined => { const x = a[a.length - 1]; return x && x.v < 0.6 ? x : undefined }

const losDias = (i: number[]) => enLista(i.map((d) => DIAS[d] + (d > 4 ? 's' : '')))
export function porDia(fotos: Foto[]) {
  const n = [0, 0, 0, 0, 0, 0, 0]
  for (const f of fotos) n[numDia(f.dia)]++
  const max = Math.max(...n), min = Math.min(...n)
  const con = (v: number) => n.flatMap((x, i) => (x === v ? [i] : []))
  const mejores = con(max), peores = con(min)
  let titulo: string, texto: string
  if (max === min) { titulo = 'Todos los días por igual'; texto = `Cada día de la semana juntó ${plural(max, 'foto', 'fotos')} en el mes.` }
  else {
    titulo = mejores.length === 1 ? (max >= 5 ? `Los ${losDias(mejores)} no los para nadie` : `Su mejor día: ${DIAS[mejores[0]]}`)
      : mejores.length === 2 ? `Los ${losDias(mejores)} son los buenos` : `${mejores.length} días empatados arriba`
    const cuantas = min === 0 ? 'ni una foto' : plural(min, 'foto', 'fotos')
    texto = peores.length === 1 ? `Los ${losDias(peores)}, ${cuantas} en todo el mes.${peores[0] > 3 ? ' Ya sabemos dónde andaban.' : ''}`
      : peores.length === 2 ? `Los ${losDias(peores)}, ${cuantas}${min ? ' cada uno' : ''} en todo el mes.`
      : `Hay ${peores.length} días de la semana ${min ? `con ${cuantas}` : 'sin una sola foto'} en todo el mes.`
  }
  return { n, max, titulo, texto, mejores }
}

export interface Premio { bicho: Bicho; nombre: string; gente: Persona[]; texto: string }
/** Quién va arriba en una cuenta. Con más de dos empatados ya no es premio. */
function punta(e: Estado, de: string[]) {
  const n = new Map<string, number>()
  for (const id of de) n.set(id, (n.get(id) ?? 0) + 1)
  const max = Math.max(0, ...n.values())
  const gente = [...n].filter(([, v]) => v === max).map(([id]) => persona(e, id)).filter((p): p is Persona => !!p)
  return max && gente.length && gente.length <= 2 ? { gente, max } : null
}
export function premios(e: Estado, c: Cierre, fotos: Foto[]): Premio[] {
  const r: Premio[] = []
  /** Verbo para mí, para alguien más y para dos */
  const frase = (gente: Persona[], [tu, el, dos]: [string, string, string], resto: string) => {
    if (gente.length === 1) return gente[0].id === e.yo ? `${tu} ${resto}.` : `${gente[0].nombre} ${el} ${resto}.`
    const orden = [...gente].sort((a, b) => Number(a.id === e.yo) - Number(b.id === e.yo))
    return `${enLista(orden.map((p) => (p.id === e.yo ? 'tú' : p.nombre)))} ${dos} ${resto} cada quien.`
  }
  // Los golpes solo traen cuatro semanas hacia atrás. Si ya no se ve el mes completo, no se premia con la mitad.
  const semanas = (Date.parse(e.lunes) - Date.parse(c.desde)) / 604_800_000
  if (semanas <= 4) {
    const golpes = e.golpes.filter((g) => enMes(c, g.creado))
    const robos = punta(e, golpes.filter((g) => g.carta === 'robo').map((g) => g.de))
    const todos = punta(e, golpes.map((g) => g.de))
    if (robos) r.push({ bicho: 'libro', nombre: 'Premio Ratero', gente: robos.gente, texto: frase(robos.gente, ['Robaste', 'robó', 'robaron'], plural(robos.max, 'carta', 'cartas') + ' en el mes') })
    else if (todos) r.push({ bicho: 'lapiz', nombre: 'Premio Giribilla', gente: todos.gente, texto: frase(todos.gente, ['Le complicaste la vida a alguien', 'le complicó la vida a alguien', 'le complicaron la vida a alguien'], plural(todos.max, 'vez', 'veces')) })
  }
  const rajes = punta(e, e.retos.filter((x) => x.estado === 'rajado' && x.cerrado && enMes(c, x.cerrado)).map((x) => x.para))
  if (rajes) r.push({ bicho: 'pesa', nombre: 'Premio Me rajo', gente: rajes.gente, texto: frase(rajes.gente, ['Te rajaste de', 'se rajó de', 'se rajaron de'], plural(rajes.max, 'reto', 'retos')) })
  const tarde = punta(e, fotos.filter((f) => Number(fHora.format(new Date(f.creado))) >= 23).map((f) => f.de))
  if (tarde) r.push({ bicho: 'reloj', nombre: 'Premio Al cuarto para las 12', gente: tarde.gente, texto: frase(tarde.gente, ['Subiste', 'subió', 'subieron'], plural(tarde.max, 'foto', 'fotos') + ' pasadas las 11 de la noche') })
  return r
}

export const regreso = (e: Estado, c: Cierre, id: string) => e.paquetes_grupo.some((x) => x.de === id && x.motivo === 'regreso' && x.lunes >= c.desde && x.lunes <= c.hasta)

/** De dónde venía y qué logró, para decidir el voto. */
export function historia(e: Estado, c: Cierre, a: Avance) {
  const m = metaPrincipal(a.p)
  const x: string[] = []
  if (m) {
    x.push(`${m.titulo}.`)
    const venia = m.tipo === 'constancia' ? (m.hoy === null ? '' : m.hoy === 0 ? 'Venía de cero' : `Venía de ${plural(m.hoy, 'día', 'días')} por semana`)
      : m.etapa === 'cero' ? 'Venía de cero' : m.etapa === 'empece' ? 'Ya había empezado' : m.etapa === 'deje' ? 'Ya lo había dejado una vez' : ''
    x.push(`${venia ? `${venia} y su confianza era` : 'Su confianza era'} ${m.confianza} de 10.`)
  }
  x.push(`Cumplió ${a.hizo} de ${a.plan}${regreso(e, c, a.p.id) ? ' y regresó después de soltarla' : ''}.`)
  return x.join(' ')
}
