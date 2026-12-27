import { useState, type CSSProperties, type MouseEvent } from 'react'
import { hora, persona, useJuego } from '../../juego'
import type { Bicho, Foto } from '../../api/tipos'
import { Av, BICHOS, Boton, Bug, Hoja, Imagen } from '../../ui/piezas'
import { cuando, deQue, nombreDe, quienValido } from './cuentas'

interface Punto { x: number; y: number }
const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

/** Las fotos del día. Primero las que me toca validar. */
export function Fotos() {
  const { e, haz, nube, toast } = useJuego()
  // Las que revisé ahorita se quedan en su lugar para ver la estampa puesta.
  const [revisadas, setRevisadas] = useState<string[]>([])
  const [pegadas, setPegadas] = useState<Record<string, Punto & { k: Bicho }>>({})
  const [pregunta, setPregunta] = useState<{ f: Foto; en: Punto } | null>(null)
  const [rechaza, setRechaza] = useState<Foto | null>(null)
  const [borra, setBorra] = useState<Foto | null>(null)
  const [todas, setTodas] = useState(false)

  const pagoYo = (f: Foto) => f.tipo === 'reto' && e.retos.find((r) => r.id === f.ref)?.de === e.yo
  const fotos = e.fotos.filter((f) => f.tipo !== 'relax' && persona(e, f.de))
  const juez = fotos.filter((f) => f.de !== e.yo && ((f.estado === 'espera' && !pagoYo(f)) || revisadas.includes(f.id))).sort((a, b) => a.creado.localeCompare(b.creado))
  const resto = fotos.filter((f) => !juez.includes(f) && (f.estado === 'espera' || (f.dia === e.hoy && (f.estado === 'vale' || f.de === e.yo))))
  const visibles = todas ? resto : resto.slice(0, 5)

  const pega = async (f: Foto, en: Punto, cumplio: boolean | null) => {
    const k = BICHOS[Math.floor(Math.random() * BICHOS.length)]
    const quien = nombreDe(e, f.de)
    const m = persona(e, f.de)?.metas.find((x) => x.id === f.meta)
    const reto = e.retos.find((r) => r.id === f.ref)
    setPregunta(null)
    setPegadas((p) => ({ ...p, [f.id]: { ...en, k } }))
    setRevisadas((r) => [...r, f.id])
    const { ok } = await haz('validar', { foto_: f.id, vale_: true, estampa_: k, x_: en.x, y_: en.y, peso_ok_: cumplio })
    if (!ok) {
      setPegadas((p) => Object.fromEntries(Object.entries(p).filter(([id]) => id !== f.id)))
      setRevisadas((r) => r.filter((id) => id !== f.id))
      return
    }
    toast(f.tipo === 'rescate' ? `Validada. ${quien} salvó su racha.` : f.tipo === 'reto' ? `Validada. ${quien} se lleva ${reto?.monedas ?? 'las'} monedas.` : m ? `Validada. ${quien} llega a ${m.racha + 1}.` : 'Validada.')
  }
  const toca = (f: Foto, ev: MouseEvent<HTMLButtonElement>) => {
    const q = ev.currentTarget.getBoundingClientRect()
    // Con teclado no hay punto tocado: va en un lugar fijo.
    const en = ev.detail ? { x: entre((ev.clientX - q.left) / q.width * 100, 15, 85), y: entre((ev.clientY - q.top) / q.height * 100, 20, 80) } : { x: 70, y: 40 }
    if (f.peso) setPregunta({ f, en }); else void pega(f, en, null)
  }
  const pideOtra = async (f: Foto) => {
    const { ok } = await haz('validar', { foto_: f.id, vale_: false, estampa_: null, x_: null, y_: null, peso_ok_: null })
    if (ok) { setRevisadas((r) => [...r, f.id]); toast(`Le pediste otra a ${nombreDe(e, f.de)}.`) }
    setRechaza(null)
  }
  const quitaFoto = async (f: Foto) => {
    // Primero el archivo: si algo falla a la mitad, la foto ya no la ve nadie y se puede volver a intentar.
    try { if (f.archivo) await nube.quita([f.archivo]) } catch { return toast('No se pudo borrar. Inténtalo otra vez.') }
    if ((await haz('borrar_foto', { foto_: f.id })).ok) toast('Foto borrada.')
    setBorra(null)
  }
  const alcanza = (f: Foto) => {
    const n = nombreDe(e, f.de), largo = persona(e, f.de)?.metas.find((m) => m.id === f.meta)?.tipo === 'largo'
    if (f.tipo === 'reto') return `El reto de ${n} sigue abierto y puede mandar otra prueba.`
    if (f.tipo === 'rescate') return `${n} tiene hasta mañana a las 12 del día para mandar otra prueba.`
    if (f.dia === e.hoy) return `${n} puede subir otra hoy, o mañana antes de las 12 del día.`
    if (largo && f.dia >= e.lunes) return `${n} puede subir otra esta semana.`
    return `${n} la puede reponer hasta mañana a las 12 del día.`
  }

  const tarjeta = (f: Foto, reviso: boolean) => {
    const p = persona(e, f.de)!, mia = f.de === e.yo, espera = f.estado === 'espera', puesta = pegadas[f.id]
    const puedo = reviso && espera
    return <li key={f.id} className="post">
      <div className="ph"><Av p={p} /><p><b>{mia ? 'Tú' : p.nombre}</b><br /><span>{deQue(e, f)}, {cuando(e, f, hora)}</span></p></div>
      {f.peso && espera && <p className="trae">Trae peso: <b>{f.peso}</b></p>}
      <div className={`pic ${f.archivo ? '' : 'nada'}`}>
        <Imagen f={f} alt={mia ? 'Tu foto' : `Foto de ${p.nombre}`} />
        {puesta && espera && <span className="st in" style={{ '--x': `${puesta.x}%`, '--y': `${puesta.y}%` } as CSSProperties}><Bug k={puesta.k} animo="happy" /></span>}
        {puedo && f.archivo && !puesta && <button type="button" className="toca" aria-label={`Validar la foto de ${p.nombre} con un personaje`} onClick={(ev) => toca(f, ev)}><span className="hint">Toca la foto y pégale un personaje si cuenta.</span></button>}
      </div>
      {puedo && !puesta && <button type="button" className="link" onClick={() => setRechaza(f)}>No me convence, que suba otra</button>}
      {!puedo && <p className="valid">{f.estado === 'vale' ? quienValido(e, f) : f.estado === 'otra' ? (f.quien === e.yo ? `Le pediste otra a ${p.nombre}` : `${nombreDe(e, f.quien)} te pidió otra`)
        : mia ? (e.gente.length > 1 ? 'Falta que alguien la valide. Si nadie contesta, cuenta sola a las 24 horas.' : 'Cuenta sola a las 24 horas.') : 'Tú pusiste las monedas, así que la valida alguien más.'}
        {f.estado === 'vale' && f.peso_ok === false && `. No ${mia ? 'hiciste' : 'hizo'} lo del peso, así que no dio monedas`}</p>}
      {mia && f.archivo && <button type="button" className="link" onClick={() => setBorra(f)}>Borrar esta foto</button>}
    </li>
  }

  return <section aria-labelledby="hoy-fotos"><h2 id="hoy-fotos">Lo de hoy</h2>
    {juez.length + resto.length === 0 && <p className="vacio">Todavía no hay fotos. La primera puede ser la tuya.</p>}
    <ul>{juez.map((f) => tarjeta(f, true))}{visibles.map((f) => tarjeta(f, false))}</ul>
    {visibles.length < resto.length && <button type="button" className="btn quiet mas" onClick={() => setTodas(true)}>Ver {resto.length - visibles.length} más</button>}

    <Hoja abierta={!!pregunta} alCerrar={() => setPregunta(null)} titulo="¿Lo hizo?" cerrar="Déjame verla otra vez">
      {pregunta && <><p>{nombreDe(e, pregunta.f.de)} traía peso: <b>{pregunta.f.peso}</b>. La foto cuenta de todos modos, pero solo da monedas si lo hizo.</p>
        <Boton accion={() => pega(pregunta.f, pregunta.en, true)}>Sí lo hizo</Boton><Boton clase="btn quiet" accion={() => pega(pregunta.f, pregunta.en, false)}>No lo hizo</Boton></>}
    </Hoja>
    <Hoja abierta={!!rechaza} alCerrar={() => setRechaza(null)} titulo="¿Que suba otra?" cerrar="Mejor no">
      {rechaza && <><p>{alcanza(rechaza)} Va a ver que fuiste tú.</p><Boton accion={() => pideOtra(rechaza)}>Sí, que suba otra</Boton></>}
    </Hoja>
    <Hoja abierta={!!borra} alCerrar={() => setBorra(null)} titulo="¿Borras esta foto?" cerrar="Mejor no">
      {borra && <><p>Nadie la vuelve a ver y no se puede recuperar. {borra.estado === 'vale' ? 'Lo que ya contó se queda.' : borra.estado === 'espera' ? 'Como nadie la ha validado, deja de contar.' : ''}</p><Boton accion={() => quitaFoto(borra)}>Sí, borrarla</Boton></>}
    </Hoja>
  </section>
}
