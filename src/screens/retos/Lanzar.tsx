import { useState } from 'react'
import { numDia, plural, suma, useJuego } from '../../juego'
import type { Persona } from '../../api/tipos'
import { Av, Boton, Bug } from '../../ui/piezas'
import { cuando } from './fechas'

export interface Borrador { quien: string; texto: string; vence: string; otra: boolean; monedas: number }
export const EN_BLANCO: Borrador = { quien: '', texto: '', vence: '', otra: false, monedas: 100 }

const GENERICAS = ['Un día sin redes', 'Levantarse a las 6', 'Caminar 5 km']
const IDEAS: [RegExp, string[]][] = [
  [/ejercicio|gimnasio|gym|corr[eo]|entren|pesas|nadar|natacion|bici|yoga|camin|box|futbol/, ['200 sentadillas', 'Correr 5 km', '100 burpees']],
  [/leer|lectura|libro/, ['Leer 50 páginas', 'Leer en voz alta en la calle', 'Acabar un libro']],
  [/comer|comida|dieta|cocin|azucar|refresco|chatarra|verdura|bajar de peso/, ['Un día sin azúcar', 'Cocinar todo lo de hoy', 'Tres días sin refresco']],
  [/ahorr|dinero|gast|deuda|presupuesto/, ['Un día sin gastar', 'Una semana sin pedir comida', 'Anotar cada gasto del día']],
  [/estudi|tesis|curso|examen|ingles|idioma|aprender|carrera|escuela/, ['Dos horas sin celular', 'Explicar tu tema en un minuto', 'Dos páginas hoy']],
]
function ideas(p: Persona | undefined): string[] {
  const t = (p?.metas ?? []).map((m) => m.titulo).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const suyas = IDEAS.filter(([r]) => t && r.test(t)).flatMap(([, x], _, todas) => (todas.length > 1 ? x.slice(0, 2) : x))
  return [...suyas, ...GENERICAS].slice(0, suyas.length ? Math.max(4, suyas.length) : 3)
}
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function Lanzar({ b, cambia, alLanzar }: { b: Borrador; cambia: (b: Borrador) => void; alLanzar: (ok: boolean) => void }) {
  const { e, haz } = useJuego()
  const [mal, setMal] = useState('')
  const pon = (x: Partial<Borrador>) => { cambia({ ...b, ...x }); setMal('') }
  const tope = Math.floor(e.monedas / 50) * 50
  const abierto = (id: string) => e.retos.some((r) => r.de === e.yo && r.para === id && ['lanzado', 'aceptado', 'prueba'].includes(r.estado))
  const otros = e.gente.filter((p) => p.id !== e.yo)
  const ocupados = otros.filter((p) => abierto(p.id))
  const quien = otros.find((p) => p.id === b.quien && !abierto(p.id))
  const monedas = Math.min(b.monedas, tope), ultimo = suma(e.hoy, 14)
  const dias = [e.hoy, suma(e.hoy, 1)]
  for (let d = numDia(e.hoy) + 2; d <= 6; d++) dias.push(suma(e.lunes, d))

  if (tope < 50) return <div className="pobre"><Bug k="reloj" animo="sad" /><p><b>Se ponen mínimo 50 monedas y tienes {e.monedas}.</b> Cada foto validada de tu meta te da 50.</p><a className="btn" href="#hoy">Ir a subir la mía</a></div>
  if (ocupados.length === otros.length) return <p>Ya tienes un reto abierto con {otros.length === 1 ? otros[0].nombre : 'cada persona del grupo'}. Cuando se resuelva, lanzas otro.</p>

  const lanza = async () => {
    const texto = b.texto.trim()
    const falta = !quien ? 'Falta a quién vas a retar.' : texto.length < 3 ? 'Falta qué tiene que hacer.' : !b.vence ? 'Falta para cuándo.' : b.vence < e.hoy || b.vence > ultimo ? `Pon una fecha entre hoy y ${cuando(e.hoy, ultimo)}.` : ''
    if (falta || !quien) { setMal(falta); return }
    alLanzar((await haz('retar', { a_quien: quien.id, texto_: texto, vence_: b.vence, monedas_: monedas })).ok)
  }
  return <form className="stack" noValidate onSubmit={(x) => { x.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
    <p className="lab" id="reto-quien">¿A quién?</p>
    <div className="whos" role="group" aria-labelledby="reto-quien">{otros.map((p) => <button key={p.id} type="button" disabled={abierto(p.id)} aria-pressed={quien?.id === p.id} onClick={() => pon({ quien: p.id })}><Av p={p} /><span>{p.nombre}</span></button>)}</div>
    {ocupados.length > 0 && <p className="gris">En gris, con quien ya tienes un reto abierto.</p>}
    <label className="lab" htmlFor="reto-que">¿Qué tiene que hacer?</label>
    <input className="inp" id="reto-que" maxLength={60} autoComplete="off" placeholder="Correr 5 km" value={b.texto} onChange={(x) => pon({ texto: x.target.value })} />
    <div className="chips" role="group" aria-label="Ideas">{ideas(quien).map((t) => <button key={t} type="button" onClick={() => pon({ texto: t })}>{t}</button>)}</div>
    <p className="lab" id="reto-cuando">¿Para cuándo?</p>
    <div className="chips" role="group" aria-labelledby="reto-cuando">
      {dias.map((d) => <button key={d} type="button" aria-pressed={!b.otra && b.vence === d} onClick={() => pon({ vence: d, otra: false })}>{mayus(cuando(e.hoy, d))}</button>)}
      <button type="button" aria-pressed={b.otra} onClick={() => pon({ otra: true, vence: '' })}>Otra fecha</button>
    </div>
    {b.otra && <input className="inp fecha" type="date" aria-label="Fecha límite, máximo dos semanas" min={e.hoy} max={ultimo} value={b.vence} onChange={(x) => pon({ vence: x.target.value })} />}
    <label className="lab" htmlFor="reto-cuanto">¿Cuánto pones?</label>
    <div className="bet"><output htmlFor="reto-cuanto"><b>{monedas}</b>de {e.monedas}</output>{tope > 50 ? <input type="range" id="reto-cuanto" min={50} max={tope} step={50} value={monedas} aria-valuetext={plural(monedas, 'moneda', 'monedas')} onChange={(x) => pon({ monedas: Number(x.target.value) })} /> : <input id="reto-cuanto" type="hidden" value={50} />}</div>
    <p className="gris">Se apartan de tus monedas. Si se raja o no cumple, regresan a ti.</p>
    <p className="err" role="status">{mal}</p>
    <Boton accion={lanza}>Retar</Boton>
  </form>
}
