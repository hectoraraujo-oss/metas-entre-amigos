// Los pasos de la entrada. Cada uno se monta de nuevo al cambiar, así que el error vive aquí.
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Bicho, Tipo } from '../../api/tipos'
import { DIAS, numDia } from '../../juego'
import { Boton, Bug } from '../../ui/piezas'
import { achica } from '../../ui/fotos'
import { esDemo } from './aparato'
import { diasDe, revisa, sugiere, tituloDe, type Borrador, type Falla, type Invitacion, type MetaConstancia, type MetaLargo, type Paso } from './borrador'
import { Caja, Dial, Dias, Etiqueta, Opcion, Prueba } from './campos'
import { COMUNES, COPIA, ETAPAS, FRENOS, ayudas, dias, diceChica, diceConfianza, diceDias, diceHoy, primeraSemana, pruebasDe } from './textos'

export interface FotoLocal { blob: Blob; url: string }
interface Props {
  b: Borrador; paso: Paso; inv: Invitacion | null; foto: FotoLocal | null
  /** Error que llegó de la nube y le toca a este paso */ inicial: string
  cambia: (x: Partial<Borrador>) => void; ponFoto: (f: Blob) => void
  sigue: () => void; agrega: (t: Tipo) => void; envia: () => Promise<void>
}

export const inicialDe = (nombre: string) => ([...nombre.trim()][0] ?? 'T').toUpperCase()
/** El primer color libre, igual que lo escoge la base. */
const colorLibre = (inv: Invitacion | null) => { for (let i = 0; i < 12; i++) if (!inv?.gente.some((g) => g.color === i)) return i; return 0 }
export function MiCara({ nombre, inv, foto }: { nombre: string; inv: Invitacion | null; foto: FotoLocal | null }) {
  return <span className={`av c${colorLibre(inv)} ${foto ? 'has' : ''}`} style={{ backgroundImage: foto ? `url("${foto.url}")` : undefined }}><b aria-hidden="true">{inicialDe(nombre)}</b></span>
}
const Dice = ({ k, children, vivo }: { k: Bicho; children: ReactNode; vivo?: boolean }) => <div className="ask"><Bug k={k} /><p aria-live={vivo ? 'polite' : undefined}>{children}</p></div>
/** Días que le quedan a esta semana, contando hoy, en hora de México. En la prueba el reloj es otro. */
const quedan = () => (esDemo ? 7 : DIAS.length - numDia(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' })))

export function Pasos(p: Props) {
  const { b, paso, inv, cambia, sigue } = p
  const [falla, setFalla] = useState<Falla | null>(p.inicial ? { texto: p.inicial } : null)
  const forma = useRef<HTMLFormElement>(null)
  if (paso.n === 'plan') return <Plan {...p} />

  const tipo = paso.t ?? 'constancia', d = tipo === 'constancia', { constancia: c, largo: l } = b, m = d ? c : l
  const pon = (x: Partial<Borrador>) => { setFalla(null); cambia(x) }
  const ponC = (x: Partial<MetaConstancia>) => pon({ constancia: { ...c, ...x } })
  const ponL = (x: Partial<MetaLargo>) => pon({ largo: { ...l, ...x } })
  const manda = (e: FormEvent) => {
    e.preventDefault()
    const f = revisa(paso, b, inv)
    setFalla(f)
    if (!f) return sigue()
    requestAnimationFrame(() => forma.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
  }
  const etiqueta = paso.t && b.tipos.length > 1 && <Etiqueta tipo={tipo} />
  const mal = !!falla

  let cuerpo: ReactNode
  switch (paso.n) {
    case 'grupo':
      cuerpo = <><Dice k="libro">Aquí se va a escribir su historia. ¿Cómo se llama el grupo?</Dice><h1 tabIndex={-1}>El nombre del grupo</h1>
        <label className="l" htmlFor="a-grupo">Nombre del grupo</label><input className="inp" id="a-grupo" maxLength={40} autoComplete="off" placeholder="Como se llama su chat" value={b.grupo} aria-invalid={mal || undefined} aria-describedby="a-err" onChange={(e) => pon({ grupo: e.target.value })} /></>
      break
    case 'nombre':
      cuerpo = <><Dice k="lapiz">Soy el que apunta todo. ¿Cómo te digo?</Dice><h1 tabIndex={-1}>Tu nombre y tu foto</h1>
        <Cara {...p} />
        <label className="l" htmlFor="a-nombre">Nombre</label><input className="inp" id="a-nombre" maxLength={20} autoComplete="given-name" placeholder="Como te dicen tus amigos" value={b.nombre} aria-invalid={mal || undefined} aria-describedby="a-err" onChange={(e) => pon({ nombre: e.target.value })} /></>
      break
    case 'tipos': {
      const alterna = (t: Tipo) => pon({ tipos: b.tipos.includes(t) ? b.tipos.filter((x) => x !== t) : [...b.tipos, t] })
      cuerpo = <><Dice k="guitarra">Una te mueve diario y la otra te lleva lejos. Puedes traer una o las dos.</Dice><h1 tabIndex={-1}>¿Qué quieres cumplir?</h1>
        <div className="opts"><Opcion marcada={b.tipos.includes('constancia')} alTocar={() => alterna('constancia')} titulo="Constancia" nota="Algo de casi diario: ejercicio, leer, comer bien" /><Opcion marcada={b.tipos.includes('largo')} alTocar={() => alterna('largo')} titulo="Largo plazo" nota="Algo que se arma poco a poco: un curso, una habilidad, un instrumento" /></div></>
      break
    }
    case 'meta': {
      const elige = (pick: string) => ponC({ pick, prueba: pick === c.pick ? c.prueba : '' })
      cuerpo = <><Dice k="libro">{COPIA[tipo].dice}</Dice>{etiqueta}<h1 tabIndex={-1}>{COPIA[tipo].titulo}</h1>
        {d ? <><div className="opts slim">{COMUNES.map((x) => <Opcion key={x} titulo={x} marcada={c.pick === x} alTocar={() => elige(x)} />)}<Opcion titulo="Escribir la mía" marcada={c.pick === 'otra'} alTocar={() => elige('otra')} /></div>
          {c.pick === 'otra' && <div className="abajo"><Caja id="a-meta" etiqueta={COPIA.constancia.campo} ejemplo={COPIA.constancia.ejemplo} valor={c.propia} alCambiar={(propia) => ponC({ propia })} mal={mal} error="a-err" enfoca /></div>}</>
          : <><Caja id="a-meta" etiqueta={COPIA.largo.campo} ejemplo={COPIA.largo.ejemplo} valor={l.titulo} alCambiar={(titulo) => ponL({ titulo })} mal={mal && !falla?.campo} error="a-err" />
            <Caja id="a-mes" etiqueta="¿Hasta dónde llegas este mes?" ejemplo="Tocar una canción completa" valor={l.mes} alCambiar={(mes) => ponL({ mes })} mal={falla?.campo === 'mes'} error="a-err" /></>}</>
      break
    }
    case 'hoy':
      cuerpo = <><Dice k="reloj" vivo={d}>{d ? diceHoy(c.hoy) : 'No importa de dónde sales. Importa que sepamos.'}</Dice>{etiqueta}<h1 tabIndex={-1}>{d ? '¿Cuántos días lo haces hoy?' : '¿Dónde vas hoy?'}</h1>
        {d ? <Dial valor={c.hoy} min={0} max={7} unidad={c.hoy === 1 ? 'día a la semana' : 'días a la semana'} etiqueta="Días a la semana que lo haces hoy" puntas={['0', '7']} alCambiar={(hoy) => ponC({ hoy })} />
          : <div className="opts">{ETAPAS.map(([k, t]) => <Opcion key={k} titulo={t} palomita={false} marcada={l.etapa === k} alTocar={() => ponL({ etapa: k })} />)}</div>}</>
      break
    case 'frenos':
      cuerpo = <><Dice k="guitarra">Aquí nadie te juzga. Dinos y vemos cómo te ayudamos.</Dice><h1 tabIndex={-1}>¿Qué te detiene?</h1><p className="sub intro">Marca las que apliquen.</p>
        <div className="opts slim">{FRENOS.map(([k, t]) => <Opcion key={k} titulo={t} marcada={b.frenos.includes(k)} alTocar={() => pon({ frenos: b.frenos.includes(k) ? b.frenos.filter((x) => x !== k) : [...b.frenos, k] })} />)}</div></>
      break
    case 'confianza':
      cuerpo = <><Dice k="pesa" vivo>{diceConfianza(m.confianza)}</Dice>{etiqueta}<h1 tabIndex={-1}>¿Cuánta confianza tienes de lograrla?</h1>
        <Dial valor={m.confianza} min={1} max={10} unidad="de 10" etiqueta="Confianza del 1 al 10" puntas={['Poca', 'Toda']} alCambiar={(confianza) => (d ? ponC({ confianza }) : ponL({ confianza }))} /></>
      break
    case 'prueba':
      cuerpo = <><Dice k="reloj">Aquí la foto habla por ti. ¿Qué nos vas a enseñar?</Dice>{etiqueta}<h1 tabIndex={-1}>¿Con qué foto lo pruebas?</h1>
        <Prueba id="a-prueba" tipo={tipo} valor={m.prueba} opciones={pruebasDe(tipo, d ? tituloDe(c) : '')} alCambiar={(prueba) => (d ? ponC({ prueba }) : ponL({ prueba }))} mal={mal} error="a-err" /></>
      break
    case 'semana': {
      const n = diasDe(c), corta = d ? primeraSemana(n, quedan()) : ''
      cuerpo = <><Dice k="libro" vivo={d}>{d ? diceDias(n, c.hoy, sugiere(c.hoy, c.confianza)) : diceChica(l.confianza)}</Dice>{etiqueta}<h1 tabIndex={-1}>Tu meta de esta semana</h1>
        {d ? <Dias dias={n} alCambiar={(x) => ponC({ dias: x })} /> : <Caja id="a-chica" etiqueta="El avance que cierras antes del domingo" ejemplo="Algo que quepa en una foto" valor={l.chica} alCambiar={(chica) => ponL({ chica })} mal={mal} error="a-err" />}
        <p className="sub nota">{corta && <>{corta} </>}Cada lunes la vuelves a poner.</p></>
      break
    }
  }
  return <form ref={forma} className={`step in ${d ? '' : 'long'}`} noValidate onSubmit={manda}><div className="body">{cuerpo}<p className="err" id="a-err" role="status">{falla?.texto}</p></div><button className="btn end" type="submit">Seguir</button></form>
}

function Cara({ b, inv, foto, ponFoto }: Props) {
  const [mal, setMal] = useState('')
  return <div className="face"><label><MiCara nombre={b.nombre} inv={inv} foto={foto} /><span className="t">{foto ? 'Toca para cambiarla' : 'Toca para poner tu foto'}</span>
    <input className="vh" type="file" accept="image/*" onChange={async (e) => {
      const f = e.target.files?.[0]
      e.target.value = ''
      if (!f) return
      try { ponFoto(await achica(f, 480, true)); setMal('') } catch { setMal('No pude abrir esa foto. Prueba con otra.') }
    }} /></label>{mal && <p className="err" role="status">{mal}</p>}</div>
}

function Plan({ b, inv, foto, envia, agrega }: Props) {
  const c = b.tipos.includes('constancia') ? b.constancia : null, l = b.tipos.includes('largo') ? b.largo : null
  const ayuda = ayudas(b.frenos, inv?.gente.map((g) => g.nombre) ?? [])
  const fichas: { t: Tipo; titulo: string; datos: [string, string][] }[] = [
    ...(c ? [{ t: 'constancia' as const, titulo: tituloDe(c), datos: [['Cada semana', dias(diasDe(c))], ['Lo pruebas con', c.prueba]] as [string, string][] }] : []),
    ...(l ? [{ t: 'largo' as const, titulo: l.titulo, datos: [['Este mes', l.mes], ['Esta semana', l.chica], ['Lo pruebas con', l.prueba]] as [string, string][] }] : []),
  ]
  return <section className="step in"><div className="body"><h1 tabIndex={-1}>Tu plan</h1>
    <div className="meh"><MiCara nombre={b.nombre} inv={inv} foto={foto} /><b className="nm">{b.nombre.trim()}</b></div>
    {fichas.map((f) => <div key={f.t} className={`goal ${f.t === 'largo' ? 'azul' : ''}`}><p className="k">{COPIA[f.t].nombre}</p><h2>{f.titulo}</h2><dl>{f.datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>)}
    {fichas.length < 2 && <button className="btn quiet" type="button" onClick={() => agrega(c ? 'largo' : 'constancia')}>{c ? 'Agregar una de largo plazo' : 'Agregar una de constancia'}</button>}
    {ayuda.length > 0 && <><h2 className="h">Quién te ayuda</h2><ul className="helpers">{ayuda.map(([f, k, x]) => <li key={f}><Bug k={k} /><p>{x}</p></li>)}</ul></>}
    {c && <><h2 className="h">Lo que viene</h2><Curva /></>}
    {l && <><h2 className="h">Tu mes por partes</h2><ol className="st4">{[['Semana 1', l.chica], ['Semana 2', 'La pones el lunes'], ['Semana 3', 'La pones el lunes'], ['Fin de mes', l.mes]].map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ol></>}
    <p className="priv">Tus fotos solo las ve tu grupo. Las borras cuando quieras.</p>
  </div><div className="end"><Boton accion={envia}>{b.modo === 'crear' ? 'Crear el grupo' : 'Entrar al grupo'}</Boton></div></section>
}

const Curva = () => <><div className="chart"><svg viewBox="0 0 320 190" role="img" aria-label="La primera semana es cuesta arriba. En el estudio, la mitad llegó al hábito antes del día 66.">
  <path d="M10 160C60 158 70 128 120 104S220 44 310 30V170H10Z" fill="var(--reloj)" opacity=".18" /><path d="M10 160C60 158 70 128 120 104S220 44 310 30" fill="none" stroke="var(--reloj)" strokeWidth="7" strokeLinecap="round" />
  <circle cx="42" cy="152" r="9" fill="var(--text)" /><circle cx="292" cy="33" r="9" fill="var(--text)" />
  <text x="16" y="66">Semana 1</text><text className="s" x="16" y="84">cuesta arriba</text><path d="M42 94V138M292 46V108" stroke="var(--soft)" strokeWidth="2" strokeDasharray="3 5" />
  <text x="302" y="130" textAnchor="end">Día 66</text><text className="s" x="302" y="148" textAnchor="end">a la mitad ya le salía solo</text></svg></div>
  <p className="note2">A unos les toma 18 días y a otros 254. Fallar un día no te tumba. <span>Lally, 2010, citado en Singh et al., 2024.</span></p></>
