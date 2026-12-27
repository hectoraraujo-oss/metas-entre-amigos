import { useEffect, useId, useState, type CSSProperties } from 'react'
import { enLista, fotosDe, nombreDia, persona, plural, semanaDe, useJuego } from '../juego'
import type { Meta, Persona, Rescate } from '../api/tipos'
import { Av, Boton, Bug, Fiesta, Fig, Hoja, Imagen, LosCinco, SubirFoto, type Animo } from '../ui/piezas'
import { cuantoFalta, enPeligro, nombreDe, unidad, plazo } from './hoy/cuentas'
import { guarda, lee } from './hoy/memoria'
import './Racha.css'

const mayus = (t: string) => t[0].toUpperCase() + t.slice(1)

export function Racha({ id }: { id: string }) {
  const { e } = useJuego()
  const r = e.rescates.find((x) => x.id === id)
  const p = r && persona(e, r.de)
  const m = p?.metas.find((x) => x.id === r?.meta)
  if (!r || !p || !m) return <main className="app s-racha nadie"><Bug k="reloj" animo="sad" /><h1>Esta racha ya no está</h1><p className="sub">Puede que ya se haya resuelto hace tiempo.</p><a className="btn" href="#hoy">Volver a Hoy</a></main>
  return r.de === e.yo ? <Mia key={r.id} r={r} m={m} p={p} /> : <Ajena key={r.id} r={r} m={m} p={p} />
}

interface Datos { r: Rescate; m: Meta; p: Persona }

/** Cómo quedó esa semana: por qué está en peligro. */
function Plan({ r, m, mia }: { r: Rescate; m: Meta; mia: boolean }) {
  const { e } = useJuego()
  const s = semanaDe(m, r.lunes), van = fotosDe(e, m.id, r.lunes).length, pasada = r.lunes < e.lunes
  const verbo = pasada ? (mia ? 'Llegaste a' : 'Llegó a') : mia ? 'Llevas' : 'Lleva'
  return <p className="plan"><span><b>{m.titulo}.</b> {m.tipo === 'largo' ? 'Se fue la semana sin foto.' : s ? `${verbo} ${van} de ${s.dias} y ${pasada ? 'se acabó la semana' : 'ya no alcanzan los días'}.` : ''}</span></p>
}

/** La pila que se ladea, y los cinco viendo qué pasa. */
function Escena({ r, p, animo, cara, dice }: { r: Rescate; p: Persona; animo: Animo; cara: Animo; dice: string }) {
  const cae = r.estado === 'perdido'
  // Cuando se cae les duele un momento y luego se reponen.
  const [repuestos, setRepuestos] = useState(false)
  useEffect(() => {
    if (!cae) return
    const t = setTimeout(() => setRepuestos(true), 2600)
    return () => clearTimeout(t)
  }, [cae])
  const n = Math.min(24, Math.max(1, r.racha)), alto = Math.min(200, n * 34)
  return <div className={`scene ${cae ? 'fallen' : r.estado === 'salvado' ? 'fixed' : ''}`} style={{ '--n': n, '--alto': `${alto}px` } as CSSProperties}>
    <div className="pile"><Fig p={p} animo={cara} /><div className={`stack-b c${p.color}`} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ '--i': i, '--k': i % 2 ? -1 : 1 } as CSSProperties} />)}</div></div>
    <div className="say-b"><p className="bubble" role="status">{dice}</p><div className="crowd"><LosCinco animo={cae && repuestos ? 'awake' : animo} /></div></div>
  </div>
}

/** La que va ganando: más votos y, si empatan, la que se propuso primero. Igual que en la base. */
const ganadora = (r: Rescate) => r.propuestas.reduce<Rescate['propuestas'][number] | undefined>((a, b) => (!a || b.votos.length > a.votos.length ? b : a), undefined)

function Propuestas({ r, alVotar }: { r: Rescate; alVotar?: (id: string) => Promise<unknown> }) {
  const { e } = useJuego()
  const cerrada = r.condicion !== null, gana = cerrada ? ganadora(r)?.id : null
  const yaVote = r.propuestas.some((x) => x.votos.includes(e.yo))
  if (!r.propuestas.length) return null
  return <ul className="props">{r.propuestas.map((x) => {
    const p = persona(e, x.de), mio = x.votos.includes(e.yo)
    return <li key={x.id} className={`prop ${cerrada ? (x.id === gana ? 'gana' : 'fuera') : ''}`}>
      <div className="ph">{p && <Av p={p} />}<p><b>{x.texto}</b><br /><span>{x.de === e.yo ? 'La propones tú' : `Propone ${nombreDe(e, x.de)}`}{x.id === gana && '. Ganó'}</span></p></div>
      <div className="votes">{x.votos.slice(0, 5).map((v) => { const q = persona(e, v); return q && <Av key={v} p={q} /> })}<span className={x.votos.length ? '' : 'none'}>{x.votos.length ? plural(x.votos.length, 'voto', 'votos') : 'Sin votos todavía'}{mio && ', con el tuyo'}</span></div>
      {alVotar && !mio && <Boton clase="vota" accion={() => alVotar(x.id)}>{yaVote ? 'Cambiar mi voto a esta' : 'Votar por esta'}<span className="vh">: {x.texto}</span></Boton>}
    </li>
  })}</ul>
}

// ===== Me pasa a mí =====

function Mia({ r, m, p }: Datos) {
  const { e, haz, manda, toast } = useJuego()
  const [subir, setSubir] = useState(false)
  const [soltar, setSoltar] = useState(false)
  // La celebración sale una vez, aunque la hayan validado con la app cerrada.
  const clave = `metas-salvadas-${e.yo}`
  const [vistas, setVistas] = useState(() => lee(clave) ?? [])
  useEffect(() => { guarda(clave, vistas) }, [clave, vistas])
  const fiesta = r.estado === 'salvado' && !vistas.includes(r.id)

  const n = r.racha, seguidas = `${n} ${unidad(m, n)}`
  const cartas = e.cartas.salvar ?? 0, solo = e.gente.length === 1
  const prueba = e.fotos.find((f) => f.tipo === 'rescate' && f.ref === r.id)
  const otras = e.rescates.filter((x) => x.de === e.yo && x.id !== r.id && enPeligro(x) && x.estado !== 'prueba')

  const conCarta = async () => { await haz('usar_carta', { carta_: 'salvar', a_quien: null, texto_: r.id }) }
  const suelta = async () => { const { ok } = await haz('responder_rescate', { rescate_: r.id, acepta: false }); setSoltar(false); if (ok) scrollTo(0, 0) }

  const [animo, cara, dice]: [Animo, Animo, string] = {
    votando: ['sad', 'sleep', n === 1 ? 'Apenas íbamos empezando. ¿Lo dejamos aquí?' : `Íbamos ${seguidas}. ¿Lo dejamos aquí?`],
    oferta: ['awake', 'sleep', 'Ya hay condición. ¡Todavía se puede!'],
    aceptado: ['awake', 'awake', 'Eso. Aquí estamos contigo.'],
    prueba: ['happy', 'awake', solo ? 'Ya la mandaste. Cuenta sola a las 24 horas.' : 'Ya la mandaste. Falta que alguien la valide.'],
    solo_carta: [cartas ? 'awake' : 'sad', 'sleep', cartas ? 'Este mes ya hubo un rescate, pero traes una carta.' : 'Este mes ya hubo un rescate. Solo la salva una carta.'],
    salvado: ['happy', 'happy', '¡Sabíamos! Seguimos con la racha completa.'],
    perdido: ['sad', 'sleep', 'Ni modo. Aquí seguimos para la que viene.'],
  }[r.estado] as [Animo, Animo, string]

  const carta = cartas > 0 && <>
    <Boton clase="card" accion={conCarta}><Bug k="pesa" animo="awake" /><span><b>Usar carta: salvar racha</b>Tienes {cartas}. {r.estado === 'solo_carta' ? 'Con ella tu racha sigue.' : 'Te libra de la condición.'}</span></Boton>
    {otras.length > 0 && <p className="note">Tienes otra racha en peligro. Si usas la carta aquí, salva esta.</p>}
  </>
  const alt = <div className="alt">{carta}<button type="button" className="link" onClick={() => setSoltar(true)}>Prefiero empezar de cero</button></div>
  const comoSeSalvo = () => prueba?.estado === 'vale' ? (prueba.quien ? `${nombreDe(e, prueba.quien)} validó tu prueba.` : prueba.estampa ? 'Validaron tu prueba.' : 'Pasó el día y tu prueba contó sola.') : 'Usaste tu carta.'

  return <main className="app s-racha">
    <p className="sub cero">{mayus(nombreDia(e.hoy))}, semana {e.grupo.semana} de 4</p>
    <h1>{r.estado === 'salvado' ? `${n === 1 ? 'Sigue siendo' : 'Siguen siendo'} ${n}` : r.estado === 'perdido' ? 'Va de nuevo' : 'No pierdas la racha'}</h1>
    {enPeligro(r) && <Plan r={r} m={m} mia />}
    <Escena r={r} p={p} animo={animo} cara={cara} dice={dice} />

    {r.estado === 'votando' && <section aria-labelledby="ra-v"><div className="hd"><h2 id="ra-v">{solo ? 'Viene tu condición' : 'El grupo decide'}</h2><span>{cuantoFalta(e, r.vota_hasta)}</span></div>
      <Propuestas r={r} />
      <p className="note">{solo ? 'Como todavía no hay nadie más, un personaje te pone la condición.' : `${r.propuestas.length ? '' : 'Todavía nadie propone. '}Gana la que junte más votos. Si nadie propone, un personaje te pone la condición.`}</p>{alt}</section>}

    {r.estado === 'oferta' && <section><div className="deal"><p>{r.propuestas.length ? 'El grupo te pide' : 'Un personaje te pide'}</p><h2>{r.condicion}</h2><p>Con eso tu racha sigue en {n}. Tienes hasta {plazo(e, r.hasta)}.</p>
      <Boton accion={() => haz('responder_rescate', { rescate_: r.id, acepta: true })}>Le entro</Boton></div>{alt}</section>}

    {r.estado === 'aceptado' && <section><div className="deal"><p>{prueba?.estado === 'otra' ? `${nombreDe(e, prueba.quien)} te pidió otra prueba` : `Tienes hasta ${plazo(e, r.hasta)}`}</p><h2>{r.condicion}</h2>
      <p>{prueba?.estado === 'otra' ? `Sube una donde se note mejor. Tienes hasta ${plazo(e, r.hasta)}.` : solo ? 'Cuando acabes, sube tu prueba.' : 'Cuando acabes, sube tu prueba y alguien la valida.'}</p>
      <button type="button" className="btn" onClick={() => setSubir(true)}>Subir mi prueba</button></div>{alt}</section>}

    {r.estado === 'prueba' && <section><div className="deal"><p>Prueba enviada</p><h2>{r.condicion}</h2><p>{solo ? 'Cuenta sola a las 24 horas.' : 'Falta que alguien la valide. Si nadie contesta en 24 horas, cuenta sola.'}</p></div>
      {prueba && <div className="pic"><Imagen f={prueba} alt="Tu prueba" /></div>}<a className="btn quiet" href="#hoy">Volver a Hoy</a></section>}

    {r.estado === 'solo_carta' && <section><div className="zero"><h2>Solo te salva una carta</h2><p>El grupo te rescata una vez al mes y ya la usaste. Tienes hasta {plazo(e, r.hasta)}.{!cartas && (e.paquetes.some((x) => !x.abierto) ? ' Tienes un paquete sin abrir y te puede salir ahí.' : ' No traes la de Salvar racha. En Cartas puedes ver si te alcanza para un paquete.')}</p>
      {!cartas && <a className="btn" href="#cartas">Ir a Cartas</a>}</div>{alt}</section>}

    {r.estado === 'perdido' && <section><div className="zero"><h2>{m.racha ? `Ya vas en ${m.racha} otra vez` : 'Empiezas en cero'}</h2><p>Tu mejor marca queda guardada: <b>{m.mejor} {unidad(m, m.mejor)}</b>. Si completas una semana, te toca un paquete.</p><a className="btn" href="#hoy">Volver a Hoy</a></div></section>}

    {r.estado === 'salvado' && <section><a className="btn" href="#hoy">Volver a Hoy</a><p className="note">{prueba?.estado === 'vale' ? 'Usaste tu rescate de este mes.' : `${cartas === 1 ? 'Te queda 1 carta' : `Te quedan ${cartas} cartas`} de salvar racha.`}</p></section>}

    <SubirFoto abierta={subir && r.estado === 'aceptado'} alCerrar={() => setSubir(false)} titulo="¿Con qué lo pruebas?" nota={<p>{r.condicion}</p>} alMandar={async (foto) => {
      const ok = await manda('rescate', r.id, foto)
      if (ok) { toast(solo ? 'Subida. Cuenta sola en 24 horas.' : 'Subida. Falta que alguien la valide.'); scrollTo(0, 0) }
      return ok
    }} />
    <Hoja abierta={soltar && enPeligro(r)} alCerrar={() => setSoltar(false)} titulo={n === 1 ? '¿Sueltas la racha?' : `¿Sueltas las ${n}?`} cerrar="">
      <p>La racha vuelve a cero y ya no hay vuelta atrás. Tu mejor marca se queda guardada.</p>
      <button type="button" className="btn" onClick={() => setSoltar(false)}>Mejor la salvo</button>
      <Boton clase="btn quiet" accion={suelta}>Sí, empiezo de cero</Boton>
    </Hoja>
    {fiesta && <Fiesta titulo="¡Racha viva!" texto={`${comoSeSalvo()} ${n === 1 ? 'Tu racha sigue en 1' : `Siguen siendo ${seguidas}`}.`} alCerrar={() => { setVistas([...vistas, r.id].slice(-40)); scrollTo(0, 0) }} />}
  </main>
}

// ===== Le pasa a alguien más =====

function Ajena({ r, m, p }: Datos) {
  const { e, haz, toast } = useJuego()
  const campo = useId()
  const [texto, setTexto] = useState('')
  const vote = r.propuestas.some((x) => x.votos.includes(e.yo)), propuse = r.propuestas.some((x) => x.de === e.yo)
  const faltan = e.gente.filter((g) => g.id !== r.de && !r.propuestas.some((x) => x.votos.includes(g.id))).map((g) => (g.id === e.yo ? 'tú' : g.nombre))
  const n = `${r.racha} ${unidad(m, r.racha)}`
  const prueba = e.fotos.find((f) => f.tipo === 'rescate' && f.ref === r.id)

  const [h, animo, cara, dice]: [string, Animo, Animo, string] = {
    votando: [`${p.nombre} te necesita`, vote ? 'awake' : 'sad', 'sleep', vote ? '¡Gracias! Ya casi hay condición.' : r.racha === 1 ? 'Apenas iba empezando. Ayúdanos a que no la pierda.' : `Iba en ${n}. Ayúdanos a que no las pierda.`],
    oferta: [`${p.nombre} ya tiene condición`, 'awake', 'sleep', 'Ya hay condición. Falta que le entre.'],
    aceptado: [`${p.nombre} le entró`, 'happy', 'awake', '¡Le entró! Gracias por no dejar que la perdiera.'],
    prueba: [`${p.nombre} ya cumplió`, 'happy', 'awake', prueba ? 'Ya mandó su prueba. Falta que alguien la valide.' : 'Ya mandó su prueba.'],
    solo_carta: [`${p.nombre} trae la racha en peligro`, 'sad', 'sleep', 'Ya usó su rescate de este mes. Solo la salva una carta suya.'],
    salvado: [`${p.nombre} salvó su racha`, 'happy', 'happy', `¡Racha viva! Sigue en ${r.racha}.`],
    perdido: [`${p.nombre} va de nuevo`, 'sad', 'sleep', `Se cayó su racha de ${r.racha}. Un mensaje tuyo ayuda.`],
  }[r.estado] as [string, Animo, Animo, string]

  const despues: Partial<Record<Rescate['estado'], string>> = {
    oferta: `${p.nombre} tiene hasta ${plazo(e, r.hasta)} para cumplir.`,
    aceptado: 'Cuando suba su prueba, te sale en Hoy para que la valides.',
    prueba: 'Si nadie contesta en 24 horas, cuenta sola.',
    salvado: prueba?.estado === 'vale' ? (prueba.quien ? `${prueba.quien === e.yo ? 'Validaste' : `${nombreDe(e, prueba.quien)} validó`} su prueba.` : 'Su prueba ya contó.') : 'Usó una carta de salvar racha.',
  }
  const propone = async () => {
    const { ok } = await haz('proponer', { rescate_: r.id, texto_: texto.trim() })
    if (ok) { setTexto(''); toast('Propuesta y votada.') }
  }

  return <main className="app s-racha">
    <p className="sub cero">{mayus(nombreDia(e.hoy))}, semana {e.grupo.semana} de 4</p>
    <h1>{h}</h1>
    {enPeligro(r) && <Plan r={r} m={m} mia={false} />}
    <Escena r={r} p={p} animo={animo} cara={cara} dice={dice} />

    {r.estado === 'votando' && <section aria-labelledby="ra-p"><div className="hd"><h2 id="ra-p">Ponle condición</h2><span>{cuantoFalta(e, r.vota_hasta)}</span></div>
      <Propuestas r={r} alVotar={(x) => haz('votar', { propuesta_: x })} />
      {!propuse && <form className="own" onSubmit={(x) => { x.preventDefault(); if (texto.trim().length >= 3) void propone() }}>
        <label htmlFor={campo}>{r.propuestas.length ? 'O propón la tuya' : 'Propón la primera'}</label>
        <input id={campo} className="inp" value={texto} maxLength={70} placeholder="Algo que pueda hacer hoy" aria-describedby={`${campo}-n`} onChange={(x) => setTexto(x.target.value)} />
        <Boton clase="btn quiet" accion={propone} disabled={texto.trim().length < 3}>Proponer y votar</Boton>
      </form>}
      <p className="note" id={`${campo}-n`}>{!propuse && `Tiene que ser sobre su meta (${m.titulo}) y poder hacerse hoy. `}{vote && faltan.length > 0 && `${faltan.length === 1 ? 'Falta el voto' : 'Faltan los votos'} de ${enLista(faltan)}.`}</p></section>}

    {r.estado !== 'votando' && r.condicion && <section aria-labelledby="ra-c"><div className="hd"><h2 id="ra-c">Su condición</h2><span>Votación cerrada</span></div>
      {r.propuestas.length ? <Propuestas r={r} /> : <div className="deal"><h2>{r.condicion}</h2><p>Nadie propuso a tiempo, así que la puso un personaje.</p></div>}
      {despues[r.estado] && <p className="note">{despues[r.estado]}</p>}</section>}
    {!r.condicion && r.estado === 'salvado' && <p className="note">{despues.salvado}</p>}

    {r.estado !== 'votando' && <section><a className={`btn ${r.estado === 'prueba' ? '' : 'quiet'}`} href="#hoy">{r.estado === 'prueba' ? 'Ver su prueba en Hoy' : 'Volver a Hoy'}</a></section>}
  </main>
}
