// El tutorial: se practica todo una vez, con cosas de mentira. Nada de aquí toca el juego.
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { metaPrincipal, plural, semanaDe, useJuego } from '../juego'
import type { Bicho, Carta } from '../api/tipos'
import { ir } from '../ruta'
import { Bug, Fig, LosCinco, type Animo } from '../ui/piezas'
import { FICHAS, Kard, ficha } from './cartas/Kard'
import { cierraTutorial, yaSabePaquetes } from './tutorial/visto'
import './Cierre.css'
import './Cartas.css'
import './Retos.css'
import './Tutorial.css'

const OSCURO = ['var(--bg)', 'var(--text)', 'var(--reloj)', 'var(--ink)']
const claro = (g: string) => [g, 'var(--ink)', 'var(--ink)', 'var(--text)']
const PASOS = [
  { n: 'hola', tema: OSCURO, C: Hola }, { n: 'foto', tema: claro('var(--guitarra-h)'), C: TuFoto }, { n: 'validar', tema: claro('var(--libro)'), C: Validar },
  { n: 'racha', tema: OSCURO, C: TuRacha }, { n: 'paquete', tema: claro('var(--reloj)'), C: Paquete }, { n: 'cartas', tema: OSCURO, C: LasCartas },
  { n: 'retos', tema: claro('var(--pesa)'), C: Reto }, { n: 'ritmo', tema: OSCURO, C: Ritmo }, { n: 'fin', tema: claro('var(--guitarra-h)'), C: Fin },
]
interface Paso { sigue: () => void }

export function Tutorial({ alCerrar }: { alCerrar: () => void }) {
  const { e } = useJuego()
  const [at, setAt] = useState(0)
  const caja = useRef<HTMLDivElement>(null)
  const { n, tema: [g, t, bt, bc], C } = PASOS[at]
  const acaba = () => { cierraTutorial(e.yo); alCerrar(); ir('hoy') }
  useEffect(() => { scrollTo(0, 0); if (at) caja.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }) }, [at])
  return <main className="s-cierre s-tutor"><div className="story" ref={caja} style={{ '--g': g, '--t': t, '--bt': bt, '--bc': bc } as CSSProperties}>
    <div className="hd">
      <ol aria-hidden="true">{PASOS.map((p, i) => <li key={p.n} className={i <= at ? 'on' : ''} />)}</ol>
      <p className="vh">Paso {at + 1} de {PASOS.length}</p>
      <div>
        <button type="button" aria-label="Regresar" disabled={!at} onClick={() => setAt(at - 1)}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3L5 10l7 7" /></svg></button>
        {at < PASOS.length - 1 && <button type="button" className="salta" onClick={acaba}>Saltar</button>}
      </div>
    </div>
    <section key={n} className="sl"><C sigue={at < PASOS.length - 1 ? () => setAt(at + 1) : acaba} /></section>
  </div></main>
}

/** Primero se practica. El botón de seguir sale cuando ya lo hiciste. */
const Hoja = ({ children, pie }: { children: ReactNode; pie: ReactNode }) => <><div className="bd">{children}</div><div className="pie">{pie}</div></>
const Btn = ({ hace, children, alt }: { hace: () => void; children: ReactNode; alt?: boolean }) => <button type="button" className={`btn ${alt ? 'alt' : ''}`} onClick={hace}>{children}</button>
const Dice = ({ children }: { children: ReactNode }) => <p className="p" role="status">{children}</p>

function Hola({ sigue }: Paso) {
  return <Hoja pie={<Btn hace={sigue}>Enséñenme</Btn>}><div className="five" aria-hidden="true"><LosCinco /></div>
    <h1 tabIndex={-1}>Te enseñamos a jugar</h1><p className="p">Vas a practicar todo una vez. Aquí nada cuenta.</p></Hoja>
}

/** Una foto dibujada, para practicar sin abrir la cámara. */
function Muestra({ de }: { de: 'mia' | 'suya' }) {
  return de === 'mia'
    ? <svg viewBox="0 0 300 220" aria-hidden="true"><rect width="300" height="220" fill="#2fd3c9" /><rect x="112" y="0" width="76" height="220" fill="#17171a" /><rect x="86" y="46" width="128" height="128" rx="34" fill="#26262b" stroke="#fbfaf5" strokeWidth="7" /><text x="150" y="112" textAnchor="middle" fontSize="38" fontWeight="800" fill="#ffd21f">32:10</text><text x="150" y="142" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fbfaf5">minutos</text></svg>
    : <svg viewBox="0 0 300 220" aria-hidden="true"><rect width="300" height="220" fill="#ff9142" /><path d="M150 62C122 44 84 42 46 50v122c38-8 76-6 104 12 28-18 66-20 104-12V50c-38-8-76-6-104 12z" fill="#fbfaf5" stroke="#17171a" strokeWidth="6" strokeLinejoin="round" /><path d="M150 62v122M68 78q32-4 60 6M68 102q32-4 60 6M68 126q32-4 60 6M232 78q-32-4-60 6M232 102q-32-4-60 6" fill="none" stroke="#17171a" strokeWidth="5" strokeLinecap="round" /></svg>
}

function TuFoto({ sigue }: Paso) {
  const { yo } = useJuego()
  const m = metaPrincipal(yo)
  const [ya, setYa] = useState(false)
  return <Hoja pie={ya ? <Btn hace={sigue}>Seguir</Btn> : <Btn hace={() => setYa(true)}>Subir foto de práctica</Btn>}>
    <h1 tabIndex={-1}>{ya ? 'Ya la mandaste' : 'Cumples y subes foto'}</h1>
    <div className={`practica ${ya ? 'ya' : ''}`}>{ya ? <><Muestra de="mia" /><b className="espera">En espera</b></> : <Bug k="lapiz" animo="awake" />}</div>
    <Dice>{ya ? 'Ahora le toca al grupo decir si cuenta. Si nadie contesta en 24 horas, cuenta sola.' : m ? <>Es tu prueba de <b>{m.titulo}</b>. Quedaste en mostrar: {m.prueba}.</> : 'Es la prueba de que sí lo hiciste.'}</Dice>
  </Hoja>
}

function Validar({ sigue }: Paso) {
  const [en, setEn] = useState<{ x: number; y: number } | null>(null)
  const toca = (ev: MouseEvent<HTMLButtonElement>) => {
    const q = ev.currentTarget.getBoundingClientRect()
    const entre = (n: number) => Math.min(80, Math.max(20, n))
    setEn(ev.detail ? { x: entre((ev.clientX - q.left) / q.width * 100), y: entre((ev.clientY - q.top) / q.height * 100) } : { x: 70, y: 40 })
  }
  return <Hoja pie={en ? <Btn hace={sigue}>Seguir</Btn> : <p className="toque">Toca la foto para validarla</p>}>
    <h1 tabIndex={-1}>{en ? '¡Sí cuenta!' : 'Tú validas las de tus amigos'}</h1>
    <button type="button" className="practica ya" aria-label="Validar la foto de práctica" onClick={toca}><Muestra de="suya" />{en && <span key={`${en.x}-${en.y}`} className="st in" style={{ '--x': `${en.x}%`, '--y': `${en.y}%` } as CSSProperties}><Bug k="libro" animo="happy" /></span>}</button>
    <Dice>{en ? 'Con una persona basta. Quien subió la foto gana 50 monedas y su racha crece.' : 'Pégale un personaje si cuenta. Si no te convence, puedes pedir otra.'}</Dice>
  </Hoja>
}

function TuRacha({ sigue }: Paso) {
  const { e, yo } = useJuego()
  const m = metaPrincipal(yo)
  const dias = m ? semanaDe(m, e.lunes)?.dias ?? 1 : 1
  const [va, setVa] = useState<'bien' | 'mal' | 'viva'>('bien')
  const animo: Animo = va === 'mal' ? 'sad' : 'happy'
  const suma = m?.tipo === 'largo' ? 'Cada semana que subes tu avance, tu racha crece.' : `Cada foto que cuenta suma una. Esta semana te propusiste ${plural(dias, 'día', 'días')}.`
  return <Hoja pie={va === 'bien' ? <Btn hace={() => setVa('mal')}>¿Y si fallo?</Btn> : va === 'mal' ? <Btn hace={() => setVa('viva')}>Le entro</Btn> : <Btn hace={sigue}>Seguir</Btn>}>
    <div className="five" aria-hidden="true"><LosCinco animo={animo} /></div>
    <h1 tabIndex={-1}>{va === 'bien' ? 'Tu racha' : va === 'mal' ? 'No pierdas la racha' : '¡Racha viva!'}</h1>
    {va === 'mal' && <div className="cond"><span>El grupo te pide</span><b>100 sentadillas</b></div>}
    <Dice>{va === 'bien' ? suma : va === 'mal' ? 'Si ya no alcanzas tu semana, el grupo te pone una condición para salvarla.' : 'La cumples, subes tu prueba y sigue donde iba. Solo te rescatan una vez al mes.'}</Dice>
  </Hoja>
}

function Paquete({ sigue }: Paso) {
  const [abre, setAbre] = useState<'no' | 'roto' | 'si'>('no')
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(reloj.current), [])
  const toca = () => { if (abre !== 'no') return; setAbre('roto'); reloj.current = setTimeout(() => { setAbre('si'); yaSabePaquetes() }, 750) }
  return <Hoja pie={abre === 'si' ? <Btn hace={sigue}>Seguir</Btn> : <p className="toque">Toca el paquete para abrirlo</p>}>
    <h1 tabIndex={-1}>{abre === 'si' ? 'Así salen las cartas' : 'Cumples tu semana y ganas un paquete'}</h1>
    <div className="s-cartas sobre">{abre === 'si' ? <><div className="chica"><Kard c={ficha('salvar')} /></div>
      <ul><li><b>Cumple tu plan</b>Uno por semana completa.</li><li><b>Regresa</b>Si perdiste una semana y vuelves.</li><li><b>Voto del mes</b>El grupo te regala una carta.</li><li><b>Cómpralo</b>300 monedas, uno por semana.</li></ul></>
      : <button type="button" className={`foil ${abre === 'roto' ? 'torn' : ''}`} aria-label="Abrir el paquete de práctica" onClick={toca}><i className="bt"><Bug k="libro" animo="happy" /></i><i className="tp" /></button>}</div>
  </Hoja>
}

function LasCartas({ sigue }: Paso) {
  const [cual, setCual] = useState<Carta | null>(null)
  const c = cual && ficha(cual)
  const fila = (ataca: boolean) => <div className="tres">{FICHAS.filter((f) => f.ataca === ataca).map((f) => <button key={f.id} type="button" className={ataca ? 'atk' : f.k} aria-pressed={cual === f.id} onClick={() => setCual(f.id)}><Bug k={f.k} animo={f.animo} />{f.nombre}</button>)}</div>
  return <Hoja pie={<Btn hace={sigue}>Seguir</Btn>}>
    <h1 tabIndex={-1}>Son seis cartas</h1>
    <div className="mazo"><h2>Te salvan</h2>{fila(false)}<h2>Con giribilla</h2>{fila(true)}</div>
    <p className="que" role="status">{c ? <><b>{c.nombre}.</b> {c.hace}</> : 'Toca cada una para ver qué hace.'}</p>
    <p className="p suave">Con las de giribilla friegas a tus amigos, pero nunca le quitan la racha a nadie.</p>
  </Hoja>
}

function Reto({ sigue }: Paso) {
  const { yo } = useJuego()
  const [dije, setDije] = useState<'si' | 'no' | null>(null)
  return <Hoja pie={dije ? <Btn hace={sigue}>Seguir</Btn> : <><Btn hace={() => setDije('si')}>Le entro</Btn><Btn alt hace={() => setDije('no')}>Me rajo</Btn></>}>
    <h1 tabIndex={-1}>{dije === 'si' ? 'Le entraste' : dije === 'no' ? 'Te rajaste' : 'Lápiz te retó'}</h1>
    <div className="s-retos"><div className="duel"><Bug k="lapiz" animo={dije === 'no' ? 'happy' : 'evil'} className="rival" /><p className="pot"><b>200</b><span>monedas</span></p><Fig p={yo} animo={dije === 'no' ? 'sad' : dije ? 'happy' : 'awake'} /></div></div>
    <div className="cond"><span>Para el viernes</span><b>200 sentadillas</b></div>
    <Dice>{dije === 'si' ? 'Subes tu prueba, la valida alguien más y te quedas con las monedas.' : dije === 'no' ? 'No pierdes nada, pero todos lo ven. Las monedas regresan a quien retó.' : 'Quien reta pone las monedas. Tú también puedes retar a quien quieras.'}</Dice>
  </Hoja>
}

const RITMO: [Bicho, string, string][] = [
  ['reloj', 'Cada lunes', 'Pones tu meta de la semana.'], ['lapiz', 'Cada domingo', 'Ves cómo le fue a cada quien y descansas.'],
  ['libro', 'Cada cuatro semanas', 'Cierra el mes y votan por quien más avanzó.'], ['guitarra', 'Cuando quieran', 'Pueden cargar una racha entre todos, como no tomar refresco.'],
]
function Ritmo({ sigue }: Paso) {
  return <Hoja pie={<Btn hace={sigue}>Seguir</Btn>}><h1 tabIndex={-1}>Lo demás llega solo</h1>
    <ul className="ritmo">{RITMO.map(([k, t, x]) => <li key={t}><Bug k={k} animo="happy" /><p><b>{t}</b>{x}</p></li>)}</ul></Hoja>
}

function Fin({ sigue }: Paso) {
  const { yo } = useJuego()
  return <Hoja pie={<Btn hace={sigue}>Empezar</Btn>}><div className="five" aria-hidden="true"><LosCinco /></div>
    <h1 tabIndex={-1}>Ya sabes jugar, {yo.nombre}</h1><p className="p">Ahora sí cuenta. Si se te olvida algo, el tutorial está en Ajustes.</p></Hoja>
}
