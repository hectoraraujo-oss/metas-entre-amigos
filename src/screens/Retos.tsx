// Retos por monedas: los míos en la arena, los de los demás en lista.
import { useEffect, useState } from 'react'
import './Retos.css'
import { nombreDia, persona, useJuego } from '../juego'
import type { Estado, Reto } from '../api/tipos'
import { Av, Boton, Bug, Fiesta, Hoja, Monedas, SubirFoto } from '../ui/piezas'
import { Arena } from './retos/Arena'
import { EN_BLANCO, Lanzar } from './retos/Lanzar'
import { cuando } from './retos/fechas'

const POR_PAGINA = 6
const abierto = (r: Reto) => r.estado === 'lanzado' || r.estado === 'aceptado' || r.estado === 'prueba'
const nom = (e: Estado, id: string) => persona(e, id)?.nombre ?? 'alguien'

/** El que me pide hacer algo va primero */
const turno = (e: Estado, r: Reto) => (r.para === e.yo ? { lanzado: 0, aceptado: 1, prueba: 2 } : { prueba: 3, aceptado: 4, lanzado: 5 })[r.estado as 'lanzado' | 'aceptado' | 'prueba']
function encabezado(e: Estado, r: Reto) {
  if (r.para === e.yo) return r.estado === 'lanzado' ? `${nom(e, r.de)} te retó` : r.estado === 'aceptado' ? 'Le entraste' : 'Prueba enviada'
  const p = nom(e, r.para)
  return r.estado === 'lanzado' ? `Retaste a ${p}` : r.estado === 'aceptado' ? `${p} le entró` : `${p} mandó su prueba`
}
function pasa(e: Estado, r: Reto) {
  const de = nom(e, r.de), para = nom(e, r.para), mio = r.para === e.yo, yoRete = r.de === e.yo
  switch (r.estado) {
    case 'lanzado': return `Falta que ${para} conteste. Es para ${cuando(e.hoy, r.vence)}`
    case 'aceptado': return `${para} le entró. Es para ${cuando(e.hoy, r.vence)}`
    case 'prueba': return `${para} ya mandó su prueba`
    case 'ganado': return mio ? `Cumpliste y te llevaste las monedas de ${de}` : `${para} cumplió y se llevó ${yoRete ? 'tus monedas' : `las monedas de ${de}`}`
    case 'rajado': return mio ? 'Te rajaste' : `${para} se rajó${yoRete ? ' y te regresaron tus monedas' : ''}`
    case 'vencido': return `Se acabó el tiempo. Las monedas regresaron a ${yoRete ? 'ti' : de}`
  }
}

function Fila({ r }: { r: Reto }) {
  const { e } = useJuego()
  const de = persona(e, r.de), para = persona(e, r.para)
  const valido = r.estado === 'prueba' && r.de !== e.yo && r.para !== e.yo
  return <li className={r.estado === 'rajado' || r.estado === 'vencido' ? 'raj' : ''}>
    <div className="two" aria-hidden="true">{de && <Av p={de} />}{para && <Av p={para} />}</div>
    <div><span className="vh">{nom(e, r.de)} contra {nom(e, r.para)}. </span><b>{r.texto}</b><span className="s">{pasa(e, r)}</span>{valido && <a className="link" href="#hoy">Ir a validarla</a>}</div>
    <span className="amt">{r.monedas}<span className="vh"> monedas</span></span>
  </li>
}

/** Retos ganados que ya se celebraron en este aparato. La primera vez, los viejos se dan por vistos. */
function useCelebra(e: Estado) {
  const clave = `retos-celebrados-${e.yo}`
  const ganados = e.retos.filter((r) => r.para === e.yo && r.estado === 'ganado')
  const [vistos, setVistos] = useState<string[]>(() => {
    try { const x: unknown = JSON.parse(localStorage.getItem(clave) ?? 'null'); if (Array.isArray(x)) return x as string[] } catch { /* sin almacenamiento */ }
    return ganados.map((r) => r.id)
  })
  const nuevo = ganados.find((r) => !vistos.includes(r.id))
  const id = nuevo?.id
  // Se anota en cuanto sale, para que no se repita aunque cierre la app a media fiesta.
  useEffect(() => { try { localStorage.setItem(clave, JSON.stringify(id ? [...vistos, id] : vistos)) } catch { /* sin almacenamiento */ } }, [clave, vistos, id])
  return { nuevo, listo: () => { if (id) setVistos((v) => [...v, id]) } }
}

export function Retos() {
  const { e, haz, manda, toast } = useJuego()
  const [lanzando, setLanzando] = useState(false)
  const [borrador, setBorrador] = useState(EN_BLANCO)
  const [subiendo, setSubiendo] = useState<string | null>(null)
  const [rajando, setRajando] = useState<string | null>(null)
  const [cuantos, setCuantos] = useState(POR_PAGINA)
  const { nuevo, listo } = useCelebra(e)

  const vivos = e.retos.filter(abierto)
  const mios = vivos.filter((r) => r.para === e.yo || r.de === e.yo).sort((a, b) => turno(e, a) - turno(e, b) || a.vence.localeCompare(b.vence))
  const ajenos = vivos.filter((r) => r.para !== e.yo && r.de !== e.yo).sort((a, b) => a.vence.localeCompare(b.vence))
  const pasados = e.retos.filter((r) => !abierto(r)).sort((a, b) => Date.parse(b.cerrado ?? b.creado) - Date.parse(a.cerrado ?? a.creado))
  const solo = e.gente.length < 2
  const subo = mios.find((r) => r.id === subiendo && r.para === e.yo && r.estado === 'aceptado')
  const rajo = mios.find((r) => r.id === rajando && r.para === e.yo && r.estado !== 'prueba')
  const dia = nombreDia(e.hoy)

  const fotoGano = nuevo && e.fotos.find((f) => f.tipo === 'reto' && f.ref === nuevo.id && f.estado === 'vale')
  const valido = fotoGano && persona(e, fotoGano.quien)

  return <main className="app s-retos">
    <div className="top"><p>{dia.charAt(0).toUpperCase() + dia.slice(1)}, semana {e.grupo.semana} de 4</p><Monedas /></div>
    <h1>{mios.length ? encabezado(e, mios[0]) : 'Retos'}</h1>
    {mios.map((r, i) => <Arena key={r.id} r={r} titulo={i ? encabezado(e, r) : undefined} alSubir={() => setSubiendo(r.id)} alRajarse={() => setRajando(r.id)} />)}

    {!mios.length && (solo || !e.retos.length) && <div className="vacio">
      <div className="pelea" aria-hidden="true"><Bug k="pesa" animo="evil" /><Bug k="lapiz" animo={solo ? 'sleep' : 'evil'} /></div>
      <h2>{solo ? 'No hay a quién retar' : 'Todo muy tranquilo'}</h2>
      <p>{solo ? <>Cuando entre alguien más, esto se pone bueno. El código de tu grupo es <b className="cod">{e.grupo.codigo}</b>.</> : 'Nadie ha retado a nadie. Alguien tiene que empezar.'}</p>
    </div>}
    {!mios.length && !solo && e.retos.length > 0 && <p className="sub">No traes ninguno encima. Todavía.</p>}

    {!solo && <div className="new"><button type="button" className="btn retar" onClick={() => setLanzando(true)}>Retar a alguien</button></div>}

    {ajenos.length > 0 && <section><h2>En juego</h2><ul className="list">{ajenos.map((r) => <Fila key={r.id} r={r} />)}</ul></section>}
    {pasados.length > 0 && <section><h2>Ya terminaron</h2><ul className="list">{pasados.slice(0, cuantos).map((r) => <Fila key={r.id} r={r} />)}</ul>
      {pasados.length > cuantos && <button type="button" className="link" onClick={() => setCuantos(cuantos + 12)}>Ver más</button>}</section>}

    <Hoja abierta={lanzando} alCerrar={() => setLanzando(false)} titulo="Lanza tu reto">
      {/* Si falla se cierra para que se lea el aviso, y lo escrito se queda guardado. */}
      <Lanzar b={borrador} cambia={setBorrador} alLanzar={(ok) => { setLanzando(false); if (ok) { setBorrador(EN_BLANCO); toast('Reto lanzado. A ver si le entra.') } }} />
    </Hoja>
    <Hoja abierta={!!rajo} alCerrar={() => setRajando(null)} titulo="¿Te rajas?" cerrar="">
      {rajo && <><p>No pierdes nada, pero todos lo van a ver.</p>
        <button type="button" className="btn" onClick={() => setRajando(null)}>Déjame pensarlo</button>
        <Boton clase="btn quiet" accion={async () => { const de = nom(e, rajo.de); const r = await haz('responder_reto', { reto_: rajo.id, acepta: false }); setRajando(null); if (r.ok) toast(`${de} ya se enteró. Suerte con eso.`) }}>Sí, me rajo</Boton></>}
    </Hoja>
    <SubirFoto abierta={!!subo} alCerrar={() => setSubiendo(null)} titulo="Tu prueba del reto" nota={subo && <p className="gris">{subo.texto}</p>} alMandar={async (b) => { if (!subo) return false; const ok = await manda('reto', subo.id, b); if (ok) toast('Prueba enviada. Falta que la validen.'); return ok }} />
    {nuevo && <Fiesta key={nuevo.id} titulo="¡Te las llevaste!" texto={`${valido ? `${valido.nombre} validó tu prueba.` : 'Tu prueba cuenta.'} Son ${nuevo.monedas} monedas de ${nom(e, nuevo.de)}.`} alCerrar={listo} />}
  </main>
}
