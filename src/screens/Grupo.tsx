// La racha de todos: una meta del grupo, sin foto, con tres vidas al mes.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { enLista, persona, plural, useJuego } from '../juego'
import type { Comun, Estado, Persona } from '../api/tipos'
import { Av, BICHOS, Boton, Bug, Hoja, type Animo } from '../ui/piezas'
import './Grupo.css'

const IDEAS = ['Sin refresco', 'Sin fumar', 'Sin redes después de las 10', 'Dormir antes de las 12', 'Sin alcohol entre semana']
const MAXIMO = 6

// Safari en modo privado puede negar localStorage. Entonces se recuerda solo mientras la app siga abierta.
const memoria: Record<string, string> = {}
const lee = (k: string) => { try { return localStorage.getItem(k) ?? memoria[k] ?? '' } catch { return memoria[k] ?? '' } }
const guarda = (k: string, v: string) => { memoria[k] = v; try { localStorage.setItem(k, v) } catch { /* queda en memoria */ } }

const quienes = (e: Estado, ids: string[]) => ids.map((id) => persona(e, id)).filter((p): p is Persona => !!p)
/** "Beto, Lalo y tú" */
const nombres = (e: Estado, gente: Persona[]) => enLista([...gente.filter((p) => p.id !== e.yo).map((p) => p.nombre), ...(gente.some((p) => p.id === e.yo) ? ['tú'] : [])])
const mueve = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

export function Grupo() {
  const { e } = useJuego()
  // Sale una vez, antes de la primera. Quien ya está en una no la necesita aunque cambie de celular.
  const [explica, setExplica] = useState(() => !lee('comun-explicada') && !e.comunes.some((c) => c.gente.includes(e.yo)))
  const abre = (v: boolean) => { setExplica(v); scrollTo(0, 0) }
  const actual = e.comunes.find((c) => c.estado === 'activa') ?? e.comunes.find((c) => c.estado === 'rota')
  return <main className="app s-grupo">
    <a className="back" href="#hoy">Volver a Hoy</a>
    {explica ? <Explica alSeguir={() => { guarda('comun-explicada', '1'); abre(false) }} /> : <>
      {actual ? <Actual key={actual.id} c={actual} /> : <SinRacha />}
      <button className="link como" type="button" onClick={() => abre(true)}>¿Cómo funciona?</button>
    </>}
  </main>
}

function Explica({ alSeguir }: { alSeguir: () => void }) {
  return <>
    <h1>Una racha entre todos</h1>
    <p className="sub">Aparte de la tuya, el grupo puede cargar una juntos.</p>
    <ol className="how">
      <li><Bug k="lapiz" /><div><h2>Se vale tu palabra</h2><p>No hay foto. Cada día dices cómo te fue. El número sube cuando cumplen todos.</p></div></li>
      <li><Bug k="pesa" /><div><h2>Tienen tres vidas</h2><p>Son para todos. Si alguien cae, se va una. Sin vidas, se rompe la racha. Cada mes vuelven a ser tres.</p></div></li>
      <li><Bug k="reloj" /><div><h2>Si no contestas, no quita vida</h2><p>Pero ese día no suma.</p></div></li>
      <li><Bug k="libro" /><div><h2>Siete días limpios</h2><p>Siete días que sumen sin que nadie caiga. Regresa una vida y cada quien gana 50 monedas.</p></div></li>
    </ol>
    <button className="btn" type="button" onClick={alSeguir}>Entendido</button>
  </>
}

// ===== Escoger la meta =====

const propuestasDe = (e: Estado) => e.comunes.filter((c) => c.estado === 'propuesta').reverse() // de la más vieja a la más nueva, así se desempata
  .sort((a, b) => b.gente.length - a.gente.length)

function SinRacha() {
  const { e, haz, toast } = useJuego()
  const [propone, setPropone] = useState(false)
  const lista = propuestasDe(e)
  const una = lista.length === 1 && !lista[0].gente.includes(e.yo) ? lista[0] : null
  const autor = una && persona(e, una.de)
  const votan = una ? quienes(e, una.gente) : []
  return <>
    <h1>{una ? (autor && autor.id !== e.yo ? `${autor.nombre} propone una meta` : 'Hay una meta propuesta') : lista.length ? 'Escojan qué cargar' : '¿Qué cargan juntos?'}</h1>
    {una ? <>
      <div className="prop"><h2>{una.titulo}</h2>
        {votan.length > 0 && <><div className="caras" aria-hidden="true">{votan.map((p) => <Av key={p.id} p={p} />)}</div><p className="s">{votan.length === 1 ? 'Ya tiene el voto de ' : 'Ya tiene los votos de '}{nombres(e, votan)}.</p></>}
      </div>
      <Boton accion={async () => { if ((await haz('entrar_comun', { comun_: una.id })).ok) toast('Va tu voto. Si arranca, ya estás dentro.') }}>Le entro</Boton>
    </> : lista.length ? <><p className="sub">Tu voto también te mete a la racha.</p><Lista /></>
      : <div className="vacio"><div className="crew" aria-hidden="true">{BICHOS.map((k) => <Bug key={k} k={k} />)}</div><p>Nadie ha propuesto nada. Puede ser algo que quieran dejar o algo que quieran hacer diario.</p></div>}
    {lista.length < MAXIMO ? <button className={lista.length ? 'btn quiet' : 'btn'} type="button" onClick={() => setPropone(true)}>{lista.length ? 'Proponer otra' : 'Proponer una meta'}</button> : <p className="nota">Ya hay seis propuestas, que es el máximo.</p>}
    <CuandoArranca />
    <Hoja abierta={propone} alCerrar={() => setPropone(false)} titulo="Propón una meta">
      <Proponer alListo={() => setPropone(false)} />
    </Hoja>
  </>
}

function CuandoArranca({ hayActiva }: { hayActiva?: boolean }) {
  const { e } = useJuego()
  if (e.gente.length < 3) return <p className="nota">Se juega entre tres o más. Primero invita a alguien al grupo.</p>
  return <p className="nota">{hayActiva ? 'Solo va una a la vez. Cuando esta se rompa, sigue la más votada, con al menos tres votos y desde el lunes siguiente a que se propuso.' : 'Arranca la más votada, con al menos tres votos, el lunes siguiente a que se propuso. Si ese lunes no los tiene, arranca cuando los junte.'}</p>
}

function Lista() {
  const { e, haz } = useJuego()
  const [ocupado, setOcupado] = useState(false)
  const [dice, setDice] = useState('')
  const lista = propuestasDe(e)
  const vota = async (c: Comun) => {
    if (ocupado) return
    const era = c.gente.includes(e.yo)
    setOcupado(true)
    const r = await haz(era ? 'salir_comun' : 'entrar_comun', { comun_: c.id })
    setOcupado(false)
    setDice(!r.ok ? 'No se pudo. Inténtalo otra vez.' : era ? 'Quitaste tu voto.' : `Tu voto es para "${c.titulo}".`)
  }
  return <div className="votos">
    <div className="opts" role="group" aria-label="Propuestas">{lista.map((c, i) => {
      const votan = quienes(e, c.gente)
      const gana = i === 0 && votan.length > 2 && votan.length > (lista[1]?.gente.length ?? 0)
      return <button key={c.id} type="button" aria-pressed={c.gente.includes(e.yo)} aria-disabled={ocupado} onClick={() => void vota(c)}
        aria-label={`${c.titulo}. ${votan.length ? `${plural(votan.length, 'voto', 'votos')}: ${nombres(e, votan)}` : 'Sin votos'}${gana ? '. Va ganando' : ''}`}>
        <span className="ti">{c.titulo}{gana && <em>Va ganando</em>}</span>
        <span className="vo"><span className="caras">{votan.slice(0, 4).map((p) => <Av key={p.id} p={p} />)}</span>{plural(votan.length, 'voto', 'votos')}</span>
      </button>
    })}</div>
    <p className="dice" role="status">{dice}</p>
  </div>
}

function Proponer({ alListo }: { alListo: () => void }) {
  const { e, haz, toast } = useJuego()
  const [texto, setTexto] = useState('')
  const [mal, setMal] = useState('')
  const va = useRef(false) // Enter no pasa por el botón, que es el que evita el doble envío
  const t = texto.trim().replace(/\s+/g, ' ')
  const igual = (a: string) => a.toLocaleLowerCase('es') === t.toLocaleLowerCase('es')
  const vivas = e.comunes.filter((c) => c.estado !== 'rota')
  const repetida = vivas.some((c) => igual(c.titulo))
  const llena = vivas.filter((c) => c.estado === 'propuesta').length >= MAXIMO
  const voto = vivas.some((c) => c.estado === 'propuesta' && c.gente.includes(e.yo))
  const listo = t.length >= 3 && t.length <= 40 && !repetida && !llena
  const manda = async () => {
    if (!listo || va.current) return
    va.current = true
    setMal('')
    const r = await haz('proponer_comun', { titulo_: t })
    va.current = false
    if (r.ok) { toast('Listo. Ya la puede votar el grupo.'); alListo() } else setMal('No se pudo proponer. Inténtalo otra vez.')
  }
  return <form className="stack" onSubmit={(x: FormEvent) => { x.preventDefault(); void manda() }}>
    <label className="vh" htmlFor="g-meta">Meta para todos</label>
    <input id="g-meta" className="inp" value={texto} maxLength={40} placeholder="Escríbela en corto" autoComplete="off" enterKeyHint="done" onChange={(x) => { setTexto(x.target.value); setMal('') }} />
    <div className="chips" role="group" aria-label="Ideas">{IDEAS.filter((i) => !vivas.some((c) => c.titulo.toLocaleLowerCase('es') === i.toLocaleLowerCase('es'))).map((i) => <button key={i} type="button" aria-pressed={igual(i)} onClick={() => { setTexto(i); setMal('') }}>{i}</button>)}</div>
    <p className="nota">{voto ? 'Solo tienes un voto. Se cambia a la que propongas.' : 'Tu voto va incluido.'}</p>
    <Boton accion={manda} disabled={!listo}>Proponer</Boton>
    <p className="err" role="status">{mal || (repetida ? 'Esa ya está. Vota por ella.' : llena ? 'Ya hay seis propuestas. Vota por una.' : '')}</p>
  </form>
}

// ===== La que va, o la última que se rompió =====

const ANIMOS: Record<number, Animo[]> = { 3: ['happy', 'happy', 'happy', 'happy', 'happy'], 2: ['happy', 'sad', 'happy', 'happy', 'happy'], 1: ['awake', 'sad', 'happy', 'sad', 'awake'], 0: ['sad', 'sad', 'sad', 'sad', 'sad'] }

function Actual({ c }: { c: Comun }) {
  const { e, toast } = useJuego()
  const [hoja, setHoja] = useState<'' | 'otra' | 'salir'>('')
  const letrero = useRef<HTMLDivElement>(null)
  const vidas = useRef<HTMLDivElement>(null)
  const antes = useRef(c.vidas)
  const rota = c.estado === 'rota'
  const quedan = rota ? 0 : Math.max(0, Math.min(3, c.vidas))
  const gente = quienes(e, c.gente)
  const contestaron = c.cuantos, hoyVan = gente.length - c.empiezan_manana.length
  const propuestas = e.comunes.filter((x) => x.estado === 'propuesta').length

  // El último número visto se guarda: casi siempre sube cuando no estás viendo.
  useEffect(() => {
    if (rota) return
    const [id, n] = lee('comun-dias').split(':')
    guarda('comun-dias', `${c.id}:${c.dias}`)
    if (id !== c.id || c.dias <= Number(n)) return
    if (mueve()) letrero.current?.animate([{ translate: '0 0' }, { translate: '0 -16px', offset: .4 }, { translate: '0 0' }], { duration: 700, easing: 'cubic-bezier(.34, 1.56, .64, 1)' })
    toast(`Día ${c.dias}. La cargan entre todos.`)
  }, [c.id, c.dias, rota, toast])
  useEffect(() => {
    if (quedan < antes.current && mueve()) vidas.current?.children[quedan]?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .4 }, { transform: 'scale(1)' }], { duration: 500 })
    antes.current = quedan
  }, [quedan])

  return <>
    <h1 className={!rota && c.titulo.length > 20 ? 'larga' : undefined}>{rota ? 'Se nos cayó' : c.titulo}</h1>
    <p className="sub">{rota ? `${c.titulo}. Se fue la última vida.`
      : quedan === 1 ? 'Una caída más y se termina.'
      : gente.length === 0 ? 'Nadie la está cargando.'
      : `${gente.length > 1 ? `La cargan ${gente.length} personas` : gente[0].id === e.yo ? 'La cargas tú' : `La carga ${gente[0].nombre}`}. ${c.desde_manana ? 'Empiezas mañana.' : contestaron === 0 ? 'Hoy nadie ha contestado.' : contestaron >= hoyVan ? 'Hoy ya contestaron todos.' : `Hoy ${contestaron === 1 ? 'ya contestó una persona' : `ya contestaron ${contestaron}`}.`}`}</p>

    <div className={`carry ${rota ? 'broke' : quedan === 1 ? 'risk' : quedan === 2 ? 'tilt' : ''}`}>
      <div className="hop" ref={letrero}><div className="slab"><i /><i /><i /><i /><i /><p className={c.dias > 99 ? 'tres' : undefined}><b>{c.dias}</b><span>{c.dias === 1 ? 'día' : 'días'}<br />{rota ? 'su marca' : 'entre todos'}</span></p></div></div>
      <div className="crew">{BICHOS.map((k, i) => <Bug key={k} k={k} animo={ANIMOS[quedan][i]} />)}</div>
    </div>
    <div className="lives" ref={vidas}>{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 32 30" aria-hidden="true" className={i < quedan ? '' : 'off'}><path d="M16 27C5 19 2 14 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-3 10-14 18z" /></svg>)}<p>{quedan === 0 ? 'Se acabaron las vidas' : quedan === 1 ? 'Queda 1 vida este mes' : `Quedan ${quedan} vidas este mes`}</p></div>
    {!rota && c.limpios > 0 && <p className="limpios">{c.limpios === 1 ? 'Va 1 día limpio' : `Van ${c.limpios} días limpios`} de 7. {quedan < 3 ? 'Al completarlos regresa una vida y ganan 50 monedas cada quien.' : 'Al completarlos ganan 50 monedas cada quien.'}</p>}

    {rota ? <Rota c={c} /> : <MiDia c={c} gente={gente} />}

    <section className="siguiente">
      <button className="btn quiet" type="button" onClick={() => setHoja('otra')}>{propuestas ? `Votar la siguiente (${propuestas})` : 'Proponer otra meta'}</button>
      {!rota && c.gente.includes(e.yo) && <button className="link" type="button" onClick={() => setHoja('salir')}>Salirme de esta racha</button>}
    </section>
    <Hoja abierta={hoja === 'otra'} alCerrar={() => setHoja('')} titulo="La siguiente del grupo">
      <CuandoArranca hayActiva={!rota} />
      {propuestas > 0 && <Lista />}
      {propuestas < MAXIMO && <Proponer alListo={() => setHoja('')} />}
    </Hoja>
    <Salir c={c} abierta={hoja === 'salir'} alCerrar={() => setHoja('')} />
  </>
}

function Salir({ c, abierta, alCerrar }: { c: Comun; abierta: boolean; alCerrar: () => void }) {
  const { haz, toast } = useJuego()
  return <Hoja abierta={abierta} alCerrar={alCerrar} titulo="¿Te sales?" cerrar="Me quedo">
    <p>{c.gente.length > 1 ? 'La racha sigue con los demás.' : 'Eres la última persona que la carga.'} Si luego regresas, cuentas desde el día siguiente. Tu racha personal no cambia.</p>
    <Boton accion={async () => { const r = await haz('salir_comun', { comun_: c.id }); alCerrar(); if (r.ok) toast('Saliste. Puedes regresar cuando quieras.') }}>Sí, salirme</Boton>
  </Hoja>
}

function Rota({ c }: { c: Comun }) {
  const { e, haz, toast } = useJuego()
  const dentro = c.gente.includes(e.yo)
  return <section className="ask">
    <h2>No fue por una sola vez</h2>
    <p>{c.dias === 0 ? 'Esta no alcanzó a sumar días.' : c.dias === 1 ? 'Aguantaron 1 día.' : `Aguantaron ${c.dias} días.`} Las vidas eran de todos. Tu racha personal sigue igual.</p>
    <Boton accion={async () => { if ((await haz('reiniciar_comun', { comun_: c.id })).ok) toast('Día cero. Empieza mañana con tres vidas.') }}>Empezar otra vez</Boton>
    <p className="chico">{dentro ? 'Entran las mismas personas y empieza mañana.' : 'Entran las mismas personas y tú. Empieza mañana.'}</p>
  </section>
}

function MiDia({ c, gente }: { c: Comun; gente: Persona[] }) {
  const { e, haz, toast } = useJuego()
  const [cai, setCai] = useState(false)
  const dentro = c.gente.includes(e.yo)
  const juegan = gente.filter((p) => !c.empiezan_manana.includes(p.id))
  const pendientes = juegan.length - c.cuantos
  const responde = (cumplio_: boolean) => haz('responder_comun', { comun_: c.id, cumplio_ })
  const sigue = c.dias ? `La racha sigue en ${c.dias}` : 'La racha sigue'

  let titulo: string, texto: string
  if (!dentro) { titulo = '¿Le entras?'; texto = 'Cuentas desde mañana. Las tres vidas son de todos.' }
  else if (c.desde_manana) { titulo = 'Empiezas mañana'; texto = 'Desde mañana dices aquí cómo te fue.' }
  else if (c.mia === null) { titulo = '¿Cómo te fue hoy?'; texto = c.cayo_alguien ? 'Alguien cayó hoy, así que el día no suma. Igual di cómo te fue.' : `${c.titulo}. Se vale tu palabra.` }
  else if (!c.mia) { titulo = 'Gracias por decirlo'; texto = `${sigue}. Al grupo le sale: "Alguien cayó hoy". Tú decides si cuentas que fuiste tú.` }
  else if (c.cayo_alguien) { titulo = 'Tú cumpliste'; texto = `Alguien cayó hoy. ${sigue}, pero hoy no suma.` }
  else if (pendientes <= 0) { titulo = gente.length === 1 ? 'Hoy cumpliste' : 'Hoy cumplieron todos'; texto = `Mañana van por el ${c.dias + 1}.` }
  else { titulo = pendientes === 1 ? 'Va. Falta una persona.' : `Va. Faltan ${pendientes}.`; texto = 'Cuando contesten todos, sube el número.' }

  return <section className="ask">
    <h2>{titulo}</h2>
    <p>{texto}</p>
    {!dentro && <Boton accion={async () => { if ((await haz('entrar_comun', { comun_: c.id })).ok) toast('Ya estás dentro. Empiezas mañana.') }}>Entrarle</Boton>}
    {dentro && !c.desde_manana && c.mia === null && <div className="pair"><Boton accion={() => responde(true)}>Hoy cumplí</Boton><button type="button" className="btn quiet" onClick={() => setCai(true)}>Hoy caí</button></div>}
    {/* Solo cuántos van. Con palomitas por persona se sabría quién cayó. */}
    <p className="cuantos">{!c.cuantos ? 'Todavía nadie contesta.' : pendientes <= 0 ? 'Ya contestaron todos.' : `${c.cuantos === 1 ? 'Ya contestó 1' : `Ya contestaron ${c.cuantos}`} de ${juegan.length}.`}</p>
    <Hoja abierta={cai && c.mia === null} alCerrar={() => setCai(false)} titulo="¿Hoy caíste?" cerrar="Todavía no">
      <p>Le pasa a cualquiera. {c.vidas <= 1 ? 'Es la última vida, así que la racha de todos se rompe.' : 'Se va una vida, pero la racha sigue.'} {gente.length < 3 ? 'Como son menos de tres, se va a saber que fuiste tú.' : 'Nadie va a ver que fuiste tú.'} Ya que lo digas no se puede cambiar.</p>
      <Boton accion={async () => { await responde(false); setCai(false) }}>Sí, hoy caí</Boton>
    </Hoja>
  </section>
}
