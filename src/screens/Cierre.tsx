// El cierre del mes, en formato historia a pantalla completa.
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { DIAS, nombreDia, persona, plural, suma, useJuego } from '../juego'
import type { Bicho, Carta, Cierre as DatosCierre, Foto, Persona } from '../api/tipos'
import { ir } from '../ruta'
import { Av, Boton, Bug, Fig, Imagen, LosCinco, type Animo } from '../ui/piezas'
import { abanico, avances, CARTAS, fotosDelMes, historia, masFlojo, porDia, premios, regreso, SALVAN, type Avance, type Premio } from './cierre/cuentas'
import './Cierre.css'

type Pag = 'portada' | 'fotos' | 'dias' | 'plan' | 'premios' | 'parami' | 'ayuda' | 'voto' | 'ganador' | 'final'
const OSCURO = ['var(--bg)', 'var(--text)', 'var(--reloj)', 'var(--ink)']
const claro = (g: string) => [g, 'var(--ink)', 'var(--ink)', 'var(--text)']
/** Fondo, texto, botón y texto del botón */
const TEMAS: Record<Pag, string[]> = {
  portada: OSCURO, fotos: claro('var(--reloj)'), dias: claro('var(--libro)'), plan: OSCURO, premios: claro('#ff5a4d'), parami: claro('var(--pesa)'),
  ayuda: claro('var(--lapiz)'), voto: OSCURO, ganador: claro('var(--reloj)'), final: claro('var(--guitarra-h)'),
}
const CARA: Record<Carta, [Bicho, Animo]> = { salvar: ['pesa', 'happy'], pausar: ['reloj', 'sleep'], extra: ['reloj', 'awake'], robo: ['libro', 'evil'], peso: ['pesa', 'evil'], mordida: ['lapiz', 'evil'] }

export function Cierre() {
  const { e } = useJuego()
  return e.cierre ? <Historia key={e.cierre.mes} c={e.cierre} /> : <Todavia />
}

function Todavia() {
  const { e } = useJuego()
  const fin = suma(e.grupo.inicio, e.grupo.mes * 28 + 27)
  const fecha = new Date(fin + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  return <main className="s-cierre"><div className="story" style={tema('portada')}><div className="sl">
    <div className="bd"><div className="five" aria-hidden="true"><LosCinco animo="awake" /></div><h1>Todavía no se acaba el mes</h1><p className="p">Cierra el {fecha}. Al día siguiente sale aquí lo que hicieron.</p></div>
    <a className="btn" href="#hoy">Volver a Hoy</a>
  </div></div></main>
}

const tema = (p: Pag) => { const [g, t, bt, bc] = TEMAS[p]; return { '--g': g, '--t': t, '--bt': bt, '--bc': bc } as CSSProperties }

function Historia({ c }: { c: DatosCierre }) {
  const { e } = useJuego()
  const caja = useRef<HTMLDivElement>(null)
  const [en, setEn] = useState<{ id: Pag; n: number }>({ id: 'portada', n: 0 })

  const fotos = fotosDelMes(e, c)
  const av = avances(e, c)
  const pr = premios(e, c, fotos)
  const solo = e.gente.length === 1
  const flojo = masFlojo(av)
  const soyYo = flojo?.p.id === e.yo
  // Si ya ayudé se queda esa persona, aunque las cuentas cambien después.
  const ayudado = persona(e, c.mi_ayuda?.para ?? null) ?? (soyYo ? undefined : flojo?.p)
  const candidatos = e.gente.filter((p) => p.id !== e.yo).flatMap((p) => av.filter((a) => a.p.id === p.id))
  const campeon = persona(e, c.gano?.quien ?? null)

  const pags: Pag[] = ['portada', 'fotos']
  if (fotos.length) pags.push('dias')
  if (av.length) pags.push('plan')
  if (pr.length) pags.push('premios')
  if (!solo && (soyYo || c.para_mi.length > 0)) pags.push('parami')
  if (!solo && ayudado) pags.push('ayuda')
  if (campeon) pags.push('ganador')
  else if (candidatos.length && !c.gano) pags.push('voto')
  pags.push('final')

  // Entre un refresco y otro puede cambiar la lista (el voto se vuelve ganador). Entonces se queda en el mismo lugar.
  const donde = pags.indexOf(en.id)
  const at = donde >= 0 ? donde : Math.min(en.n, pags.length - 1)
  const id = pags[at]
  const ve = (n: number) => { const x = Math.max(0, Math.min(pags.length - 1, n)); setEn({ id: pags[x], n: x }) }
  const sigue = () => ve(at + 1)
  // Donde hay que escoger, un toque o la flecha no se brincan la pregunta.
  const escoge = () => !!caja.current?.querySelector('[data-escoge]')

  const vista = useRef<Pag>(id)
  useEffect(() => {
    if (vista.current === id) return
    vista.current = id
    scrollTo(0, 0)
    caja.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [id])
  useEffect(() => {
    const k = (x: KeyboardEvent) => {
      if (x.altKey || x.ctrlKey || x.metaKey || (x.target as Element).closest?.('input, textarea')) return
      if (x.key === 'ArrowLeft') ve(at - 1)
      if (x.key === 'ArrowRight' && !escoge()) sigue()
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  })
  const toca = (x: MouseEvent<HTMLElement>) => {
    if (escoge() || (x.target as Element).closest('button, a, input, label')) return
    const r = x.currentTarget.getBoundingClientRect()
    ve(at + ((x.clientX - r.left) / r.width < .3 ? -1 : 1))
  }

  return <main className="s-cierre">
    <div className="story" ref={caja} style={tema(id)} onClick={toca}>
      <div className="hd">
        <ol aria-hidden="true">{pags.map((p, i) => <li key={p} className={i <= at ? 'on' : ''} />)}</ol>
        <p className="vh">Pantalla {at + 1} de {pags.length}</p>
        <div>
          <button type="button" aria-label="Regresar" disabled={at === 0} onClick={() => ve(at - 1)}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3L5 10l7 7" /></svg></button>
          <a href="#resumen" aria-label="Salir"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></a>
        </div>
      </div>
      <section key={id} className={`sl ${id === 'ganador' ? 'sun' : ''}`}>
        {id === 'portada' && <Pagina pie={<Seguir alSeguir={sigue}>A ver</Seguir>}>
          <div className="five" aria-hidden="true"><LosCinco /></div><h1 tabIndex={-1}>Se acabó el mes. Esto {solo ? 'hiciste' : 'hicieron'}.</h1><p className="p">Cuatro semanas, {av.length > 1 ? `${av.length} personas` : 'una persona'}.</p>
        </Pagina>}
        {id === 'fotos' && <PagFotos fotos={fotos} alSeguir={sigue} />}
        {id === 'dias' && <PagDias fotos={fotos} alSeguir={sigue} />}
        {id === 'plan' && <Pagina pie={<Seguir alSeguir={sigue} />}>
          <h1 tabIndex={-1}>{solo ? 'Así te fue' : 'Así va cada quien'}</h1>
          <ul className="go">{av.map((a) => <li key={a.p.id} className={`c${a.p.color}`}><Av p={a.p} /><p><b>{a.p.id === e.yo ? 'Tú' : a.p.nombre}</b><span>{a.hizo} de {a.plan}</span></p><div aria-hidden="true"><i style={{ '--v': a.v } as CSSProperties} /></div></li>)}</ul>
          <p className="p suave">{solo ? 'Contra tu propio plan.' : 'Cada quien contra su propio plan.'}</p>
        </Pagina>}
        {id === 'premios' && <PagPremios lista={pr} alSeguir={sigue} />}
        {id === 'parami' && <ParaMi c={c} yo={av.find((a) => a.p.id === e.yo)} alSeguir={sigue} />}
        {id === 'ayuda' && ayudado && <Ayuda key={ayudado.id} c={c} p={ayudado} a={av.find((a) => a.p.id === ayudado.id)} alSeguir={sigue} />}
        {id === 'voto' && <Voto c={c} lista={candidatos} alSeguir={sigue} />}
        {id === 'ganador' && campeon && <Ganador c={c} p={campeon} alSeguir={sigue} />}
        {id === 'final' && <Final yo={av.find((a) => a.p.id === e.yo)} />}
      </section>
    </div>
  </main>
}

const Pagina = ({ children, pie, escoge }: { children: ReactNode; pie: ReactNode; escoge?: boolean }) => <><div className="bd" data-escoge={escoge || undefined}>{children}</div>{pie}</>
const Seguir = ({ alSeguir, children = 'Seguir', clase = 'btn' }: { alSeguir: () => void; children?: ReactNode; clase?: string }) => <button className={clase} type="button" onClick={alSeguir}>{children}</button>

function PagFotos({ fotos, alSeguir }: { fotos: Foto[]; alSeguir: () => void }) {
  const { e } = useJuego()
  const fan = abanico(fotos)
  if (!fotos.length) return <Pagina pie={<Seguir alSeguir={alSeguir} />}><Bug k="reloj" animo="sleep" className="grande" /><h1 tabIndex={-1}>Este mes no hubo fotos</h1><p className="p">Pasa. Con una ya arranca el que sigue.</p></Pagina>
  return <Pagina pie={<Seguir alSeguir={alSeguir} />}>
    {fan.length > 0 && <div className="fan">{fan.map((f) => <div key={f.id}><Imagen f={f} estampa={false} alt={`Foto de ${persona(e, f.de)?.nombre ?? 'alguien'}: ${persona(e, f.de)?.metas.find((m) => m.id === f.meta)?.titulo ?? 'su meta'}`} /></div>)}</div>}
    <h1 className="huge" tabIndex={-1}>{fotos.length}</h1>
    <p className="p">{fotos.length === 1 ? 'foto. Una vez que alguien pudo no hacerlo.' : `fotos. ${fotos.length} veces que alguien pudo no hacerlo.`}</p>
  </Pagina>
}

function PagDias({ fotos, alSeguir }: { fotos: Foto[]; alSeguir: () => void }) {
  const d = porDia(fotos)
  return <Pagina pie={<Seguir alSeguir={alSeguir} />}>
    <h1 tabIndex={-1}>{d.titulo}</h1>
    <div className="bars" role="img" aria-label={`Fotos por día: ${d.n.map((n, i) => `${DIAS[i]} ${n}`).join(', ')}.`}>{d.n.map((n, i) => <div key={i} className={d.mejores.length < 7 && d.mejores.includes(i) ? 'pk' : ''}><b>{n}</b><i style={{ '--h': n / d.max } as CSSProperties} /><span>{DIAS[i].slice(0, 2)}</span></div>)}</div>
    <p className="p">{d.texto}</p>
  </Pagina>
}

const PagPremios = ({ lista, alSeguir }: { lista: Premio[]; alSeguir: () => void }) => <Pagina pie={<Seguir alSeguir={alSeguir} />}>
  <h1 tabIndex={-1}>{lista.length === 1 ? 'El premio que nadie pidió' : 'Los premios que nadie pidió'}</h1>
  <ul className="prz">{lista.map((x) => <li key={x.nombre}><Bug k={x.bicho} animo="evil" /><div><b>{x.nombre}</b><p>{x.gente.map((p) => <Av key={p.id} p={p} />)}{x.texto}</p></div></li>)}</ul>
</Pagina>

function ParaMi({ c, yo, alSeguir }: { c: DatosCierre; yo?: Avance; alSeguir: () => void }) {
  const { e } = useJuego()
  const chica = c.para_mi.some((x) => x.como === 'chica')
  return <Pagina pie={<Seguir alSeguir={alSeguir} />}>
    <div className="five" aria-hidden="true"><LosCinco /></div>
    {c.para_mi.length ? <>
      <h1 tabIndex={-1}>El grupo tiene algo para ti</h1>
      <ul className="regalos">{c.para_mi.map((x) => {
        const p = persona(e, x.de)
        const n = p?.nombre ?? 'Alguien'
        return <li key={x.de}>{p && <Av p={p} />}<p>{x.como === 'lunes' ? <><b>{n} te va a escribir cada lunes.</b> Para que no empieces la semana en silencio.</> : x.como === 'carta' ? <><b>{n} te regaló una carta que salva.</b> Ya está en tus cartas.</> : <><b>{n} te propone una meta más chica:</b> {x.texto ?? 'platíquenla'}. Tú decides.</>}</p></li>
      })}</ul>
      {chica && <a className="cambia" href="#ajustes">Cambiar mi meta</a>}
    </> : <>
      <h1 tabIndex={-1}>Aquí sigues</h1>
      <p className="p">{yo?.hizo ? `Este mes cumpliste ${plural(yo.hizo, 'vez', 'veces')}, y eso ya nadie te lo quita.` : 'Este mes no se dio, y no pasa nada.'} El que sigue arranca con una foto. Si tu plan te queda grande, hazlo más chico.</p>
    </>}
  </Pagina>
}

type Como = 'lunes' | 'chica' | 'carta'
function Ayuda({ c, p, a, alSeguir }: { c: DatosCierre; p: Persona; a?: Avance; alSeguir: () => void }) {
  const { e, haz, toast } = useJuego()
  const [como, setComo] = useState<Como | null>(null)
  const [texto, setTexto] = useState('')
  const salva = SALVAN.filter((k) => (e.cartas[k] ?? 0) > 0)
  const mia = c.mi_ayuda
  const opciones: [Como, string, string][] = [
    ['lunes', 'Le escribo cada lunes', 'Un mensaje tuyo al empezar la semana.'],
    ['chica', 'Pensamos una meta más chica', `Se la propones, y ${p.nombre} decide.`],
  ]
  if (salva.length) opciones.push(['carta', 'Le regalo una carta que salva', salva.includes('salvar') || salva.length === 1 ? `Sale de las tuyas: ${CARTAS[salva[0]]}.` : 'Sale de las tuyas.'])
  // Pudo gastarse la carta en otro celular mientras escogía.
  const va = como === 'carta' && !salva.length ? null : como
  const t = texto.trim()
  return <Pagina escoge={!mia} pie={mia ? <Seguir alSeguir={alSeguir} /> : <>
    {va && <Boton disabled={va === 'chica' && t.length < 3} accion={async () => { if ((await haz('ayudar', { a_quien: p.id, como_: va, texto_: va === 'chica' ? t : null })).ok) toast(`Listo. Le va a llegar a ${p.nombre}.`) }}>Cuenten conmigo</Boton>}
    <Seguir clase={va ? 'btn alt' : 'btn'} alSeguir={alSeguir}>Esta vez no puedo</Seguir>
  </>}>
    <div className="hug"><div className="side" aria-hidden="true">{(['guitarra', 'pesa'] as Bicho[]).map((k) => <Bug key={k} k={k} animo={mia ? 'happy' : 'awake'} />)}</div><Fig p={p} animo={mia ? 'happy' : 'sleep'} /><div className="side" aria-hidden="true">{(['reloj', 'libro'] as Bicho[]).map((k) => <Bug key={k} k={k} animo={mia ? 'happy' : 'awake'} />)}</div></div>
    <h1 tabIndex={-1}>{mia ? 'Ya le echaste la mano' : `No soltamos a ${p.nombre}`}</h1>
    {mia ? <p className="p">{mia.como === 'lunes' ? `Quedaste en escribirle a ${p.nombre} cada lunes.` : mia.como === 'carta' ? `Le regalaste a ${p.nombre} una carta que salva.` : `Le propusiste a ${p.nombre}: ${mia.texto ?? 'una meta más chica'}.`}</p> : <>
      <p className="p">{a ? `Cumplió ${a.hizo} de ${a.plan}${regreso(e, c, p.id) ? ', y regresó después de soltarla' : ''}. ` : ''}¿Cómo le echas la mano?</p>
      <div className="ops" role="group" aria-label="Formas de ayudar">{opciones.map(([k, b, s]) => <button key={k} type="button" aria-pressed={va === k} onClick={() => setComo(va === k ? null : k)}><b>{b}</b><span>{s}</span></button>)}</div>
      {va === 'chica' && <label className="propon">Meta que le propones<input className="inp" value={texto} maxLength={70} autoComplete="off" enterKeyHint="done" placeholder="Dos días por semana" onChange={(x) => setTexto(x.target.value)} /></label>}
    </>}
  </Pagina>
}

function Voto({ c, lista, alSeguir }: { c: DatosCierre; lista: Avance[]; alSeguir: () => void }) {
  const { e, haz, toast } = useJuego()
  const [cambia, setCambia] = useState(false)
  const [para, setPara] = useState(c.mi_voto?.para ?? '')
  const [carta, setCarta] = useState<Carta | ''>(c.mi_voto?.carta ?? '')
  const regalo = useRef<HTMLDivElement>(null)
  const quien = lista.find((a) => a.p.id === para)?.p
  const mio = c.mi_voto && persona(e, c.mi_voto.para)
  const limite = suma(c.hasta, 3) // se cierra al empezar el cuarto día
  const plazo = e.hoy > limite ? 'Se acabó el plazo sin votos. El primero que llegue decide.' : `Se cierra a los tres días, el ${nombreDia(limite)} en la noche, o antes si votan todos.`
  const van = `${c.votaron === 1 ? 'Va' : 'Van'} ${c.votaron} de ${e.gente.length}.`

  if (c.mi_voto && mio && !cambia) return <Pagina pie={<><Seguir alSeguir={alSeguir} /><button className="btn alt" type="button" onClick={() => setCambia(true)}>Cambiar mi voto</button></>}>
    <div className="champ chico"><Fig p={mio} animo="happy" /></div>
    <h1 tabIndex={-1}>Votaste por {mio.nombre}</h1>
    <p className="p">Le regalas {CARTAS[c.mi_voto.carta]}.</p>
    <p className="p suave" role="status">{van} {plazo}</p>
  </Pagina>

  const vota = async () => {
    if (!quien || !carta) return
    if ((await haz('votar_mes', { a_quien: quien.id, carta_: carta })).ok) { setCambia(false); toast('Va tu voto.'); scrollTo(0, 0) }
  }
  return <Pagina escoge pie={<><Boton disabled={!quien || !carta} accion={vota}>Votar</Boton><Seguir clase="btn alt" alSeguir={() => (cambia ? setCambia(false) : alSeguir())}>{cambia ? 'Dejar mi voto como está' : 'Votar después'}</Seguir></>}>
    <h1 tabIndex={-1}>¿De quién fue el mes?</h1>
    <p className="p suave">No es quien más hizo. Es quien más avanzó para lo que le cuesta.</p>
    <div className="vot" role="group" aria-label="Personas">{lista.map((a) => <button key={a.p.id} type="button" aria-pressed={para === a.p.id} onClick={() => { setPara(a.p.id); requestAnimationFrame(() => regalo.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })) }}><Av p={a.p} /><span><b>{a.p.nombre}</b><span className="s">{historia(e, c, a)}</span></span></button>)}</div>
    {quien && <div className="gift" ref={regalo} role="group" aria-labelledby="c-regalo"><p id="c-regalo">¿Qué carta le regalas a {quien.nombre}?</p><div>{(Object.keys(CARTAS) as Carta[]).map((k) => <button key={k} type="button" aria-pressed={carta === k} onClick={() => setCarta(k)}>{CARTAS[k]}</button>)}</div></div>}
    <p className="tiny">{van} {plazo}</p>
  </Pagina>
}

function Ganador({ c, p, alSeguir }: { c: DatosCierre; p: Persona; alSeguir: () => void }) {
  const { e } = useJuego()
  const g = c.gano!
  const yo = p.id === e.yo
  const [bicho, animo] = CARA[g.carta]
  const votos = plural(g.votos, 'voto', 'votos')
  return <Pagina pie={<Seguir alSeguir={alSeguir} />}>
    <div className="champ"><Fig p={p} animo="happy" /></div>
    <h1 tabIndex={-1}>{yo ? 'El mes fue tuyo' : `El mes fue de ${p.nombre}`}</h1>
    <p className="p">{yo ? `Tuviste ${votos}. La carta ya está con las tuyas.` : `Tuvo ${votos} y se lleva esta carta.${c.mi_voto?.para === p.id ? (g.votos === 1 ? ' Fue el tuyo.' : ' Uno fue tuyo.') : ''}`}</p>
    <div className="premio"><Bug k={bicho} animo={animo} /><b>{CARTAS[g.carta]}</b></div>
  </Pagina>
}

function Final({ yo }: { yo?: Avance }) {
  const { yo: mi } = useJuego()
  const varias = mi.metas.length > 1
  return <Pagina escoge pie={<><button className="btn" type="button" onClick={() => ir('hoy')}>{varias ? 'Sigo con estas metas' : 'Sigo con esta meta'}</button><button className="btn alt" type="button" onClick={() => ir('ajustes')}>{varias ? 'Cambiar mis metas' : 'Cambiar mi meta'}</button></>}>
    <h1 tabIndex={-1}>¿Y el mes que viene?</h1>
    <p className="p">{yo?.hizo ? `Cumpliste ${yo.hizo} de ${yo.plan}. ` : ''}Tu racha y tus cartas se quedan contigo.</p>
    <ul className="metas">{mi.metas.map((m) => <li key={m.id}>{m.titulo}</li>)}</ul>
  </Pagina>
}
