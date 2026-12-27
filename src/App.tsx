import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { hayNube, nubeReal, type Nube } from './api/nube'
import type { Demo } from './api/demo'
import type { Estado } from './api/tipos'
import { Partida, faltaHoy, useJuego } from './juego'
import { Bug, Hoja, Boton } from './ui/piezas'
import { ir, useRuta } from './ruta'
import { Acceso } from './screens/Acceso'
import { Hoy } from './screens/Hoy'
import { Racha } from './screens/Racha'
import { Resumen } from './screens/Resumen'
import { Cartas } from './screens/Cartas'
import { Retos } from './screens/Retos'
import { Grupo } from './screens/Grupo'
import { Cierre } from './screens/Cierre'
import { Ajustes } from './screens/Ajustes'
import { Tutorial } from './screens/Tutorial'
import { pideTutorial } from './screens/tutorial/visto'

const esDemo = new URLSearchParams(location.search).has('demo') || !hayNube
const Carga = ({ texto }: { texto: string }) => <div className="carga"><Bug k="reloj" />{texto}</div>

export function App() {
  const [nube, setNube] = useState<Nube | null>(null)
  const [e, setE] = useState<Estado | null | undefined>(undefined)
  const [mal, setMal] = useState(false)
  const [n, setN] = useState(0)
  const [t, setT] = useState<{ x: string; k: number; en: Element } | null>(null)
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  const toast = useCallback((x: string) => { clearTimeout(reloj.current); setT({ x, k: Date.now(), en: [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body }); reloj.current = setTimeout(() => setT(null), 3200) }, [])
  const carga = useCallback(async () => {
    setMal(false)
    try {
      const u = nube ?? (esDemo ? await (await import('./api/demo')).nubeDemo() : await nubeReal())
      if (!nube) setNube(u)
      setE(await u.estado())
      setN((v) => v + 1)
    } catch (x) { console.error(x); setMal(true) }
  }, [nube])
  // Solo al abrir. Después refresca la partida.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => { void carga() }, [])
  const sale = useCallback(() => setE(null), [])
  if (mal) return <div className="carga"><Bug k="lapiz" animo="sad" />No pude abrir tu grupo.<button className="btn" onClick={() => void carga()}>Intentar otra vez</button></div>
  if (!nube || e === undefined) return <Carga texto={esDemo ? 'Preparando el grupo de prueba…' : 'Abriendo tu grupo…'} />
  return <>
    {e ? <Partida key={n} nube={nube} inicial={e} toast={toast} alSalir={sale}><Pantallas /></Partida> : <Acceso nube={nube} toast={toast} alEntrar={async () => { await carga(); ir('hoy') }} />}
    {esDemo && <PanelDemo demo={nube as Demo} alCambiar={carga} />}
    <Toast t={t} />
  </>
}

/** Si hay una hoja abierta, el aviso sale dentro de ella; afuera quedaría tapado. */
function Toast({ t }: { t: { x: string; k: number; en: Element } | null }) {
  return createPortal(<div key={t?.k} className={`toast ${t ? 'on' : ''}`} role="status">{t?.x}</div>, t?.en.isConnected ? t.en : document.body)
}

function Pantallas() {
  const { pagina, id } = useRuta()
  const { e } = useJuego()
  const [nuevo, setNuevo] = useState(() => pideTutorial(e.yo))
  useEffect(() => { scrollTo(0, 0) }, [pagina, id])
  if (nuevo || pagina === 'tutorial') return <Tutorial alCerrar={() => setNuevo(false)} />
  if (pagina === 'cierre') return <Cierre />
  return <>
    {pagina === 'racha' ? <Racha id={id} /> : pagina === 'resumen' ? <Resumen /> : pagina === 'cartas' ? <Cartas /> : pagina === 'retos' ? <Retos /> : pagina === 'grupo' ? <Grupo /> : pagina === 'ajustes' ? <Ajustes /> : <Hoy />}
    <Nav pagina={pagina} />
  </>
}

function Nav({ pagina }: { pagina: string }) {
  const { e, yo } = useJuego()
  const avisos: Record<string, boolean> = {
    hoy: yo.metas.some((m) => faltaHoy(e, m)) || e.fotos.some((f) => f.estado === 'espera' && f.de !== e.yo),
    cartas: e.paquetes.some((p) => !p.abierto),
    retos: e.retos.some((r) => r.para === e.yo && r.estado === 'lanzado'),
    resumen: false,
  }
  return <nav className="nav" aria-label="Pantallas"><ul>{[['hoy', 'Hoy'], ['resumen', 'Resumen'], ['cartas', 'Cartas'], ['retos', 'Retos']].map(([k, n]) =>
    <li key={k}><a href={`#${k}`} aria-current={pagina === k ? 'page' : undefined}>{n}{avisos[k] && pagina !== k && <i><span className="vh">, hay algo nuevo</span></i>}</a></li>)}</ul></nav>
}

/** Solo en modo demo: cambiar de persona y adelantar el reloj. */
function PanelDemo({ demo, alCambiar }: { demo: Demo; alCambiar: () => Promise<void> }) {
  const [ver, setVer] = useState(false)
  const hace = (f: () => unknown) => async () => { await f(); await alCambiar(); setVer(false) }
  return <>
    <button type="button" className="demo-b" onClick={() => setVer(true)}>Demo: {demo.personas.find((p) => p.uid === demo.yo())?.nombre}</button>
    <Hoja abierta={ver} alCerrar={() => setVer(false)} titulo="Modo de prueba">
      <p style={{ color: 'var(--soft)' }}>Todo pasa en este aparato. Cambia de persona para validar fotos o adelanta el tiempo.</p>
      <div className="chips">{demo.personas.map((p) => <button key={p.uid} type="button" aria-pressed={p.uid === demo.yo()} onClick={hace(() => demo.soy(p.uid))}>{p.nombre}</button>)}</div>
      <div className="chips"><button type="button" onClick={hace(() => demo.avanza(3))}>+3 horas</button><button type="button" onClick={hace(() => demo.avanza(24))}>+1 día</button><button type="button" onClick={hace(() => demo.avanza(168))}>+1 semana</button><button type="button" onClick={hace(() => demo.regala())}>Dame cartas y monedas</button></div>
      <Boton clase="btn quiet" accion={hace(() => demo.reinicia())}>Empezar la prueba de cero</Boton>
    </Hoja>
  </>
}
