import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Aviso, type Nube } from '../api/nube'
import { dejaTutorial } from './tutorial/visto'
import type { Tipo } from '../api/tipos'
import { Boton, LosCinco } from '../ui/piezas'
import { esDemo, esIphone, instalada, pideInstalar, useInstalar } from './acceso/aparato'
import { VACIO, arma, camino, donde, guarda, lee, olvida, revisa, type Borrador, type Invitacion, type Paso } from './acceso/borrador'
import { BotonCompartir, BotonCopiar, Clave, Llave } from './acceso/campos'
import { enBloques, limpia, textoInvitacion } from './acceso/compartir'
import { Instalar, type Destino } from './acceso/Instalar'
import { Pasos, inicialDe, type FotoLocal } from './acceso/Pasos'
import { quienes } from './acceso/textos'
import './Acceso.css'

type Vista = 'cargando' | 'puerta' | 'bienvenida' | 'instalar' | 'recuperar' | 'pasos' | 'lista'
const NO_EXISTE = 'Ese código no existe. Revísalo con quien te invitó.'
const mensaje = (x: unknown) => { if (x instanceof Aviso) return x.message; console.error(x); return 'Algo falló. Inténtalo otra vez.' }

function arranque(): { b: Borrador; vista: Vista } {
  const url = limpia(new URLSearchParams(location.search).get('grupo') ?? '')
  const g = lee()
  // Una liga nueva manda sobre lo que se había quedado a medias, pero no borra lo escrito.
  const b: Borrador = url && g?.url !== url ? { ...(g ?? VACIO), modo: 'entrar', codigo: url, url, paso: null } : g ?? VACIO
  return { b, vista: b.modo === 'crear' ? (b.paso ? 'pasos' : 'puerta') : b.codigo ? 'cargando' : 'puerta' }
}

export function Acceso({ nube, toast, alEntrar }: { nube: Nube; toast: (t: string) => void; alEntrar: () => Promise<void> }) {
  const [inicio] = useState(arranque)
  const [b, setB] = useState(inicio.b)
  const [vista, setVista] = useState<Vista>(inicio.vista)
  const [inv, setInv] = useState<Invitacion | null>(null)
  const [mal, setMal] = useState('')
  const [foto, setFoto] = useState<FotoLocal | null>(null)
  const [destino, setDestino] = useState<Destino>('entrar')
  const [enNavegador, setEnNavegador] = useState(false)
  /** Error de la nube para un paso. vez fuerza a montarlo de nuevo. */
  const [regreso, setRegreso] = useState({ texto: '', vez: 0 })
  const [corrige, setCorrige] = useState(false)
  const [fin, setFin] = useState<{ llave: string; codigo: string; creo: boolean } | null>(null)
  const caja = useRef<HTMLElement>(null)

  const cambia = (x: Partial<Borrador>) => setB((v) => ({ ...v, ...x }))
  const pasos = camino(b), at = b.paso ? Math.max(0, donde(b, b.paso)) : 0, paso = pasos[at]
  const lugar = vista === 'pasos' ? `${paso.n}-${paso.t ?? ''}-${regreso.vez}` : vista

  useEffect(() => { if (vista !== 'lista') guarda(b) }, [b, vista])
  useEffect(() => {
    scrollTo(0, 0)
    const c = caja.current
    ;(c?.querySelector<HTMLElement>('[aria-invalid=true]') ?? c?.querySelector<HTMLElement>('h1'))?.focus({ preventScroll: true })
  }, [lugar])
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url) }, [foto])
  useEffect(() => {
    if (inicio.vista !== 'cargando') return
    let vivo = true
    nube.llama('invitacion', { codigo_: inicio.b.codigo }).then((i) => {
      if (!vivo) return
      if (i) { setInv(i); setVista(inicio.b.paso ? 'pasos' : 'bienvenida') } else { setMal(NO_EXISTE); setVista('puerta') }
    }, (x) => { if (vivo) { setMal(mensaje(x)); setVista('puerta') } })
    return () => { vivo = false }
  }, [inicio, nube])

  const busca = async (codigo: string) => {
    try {
      const i = await nube.llama('invitacion', { codigo_: codigo })
      if (!i) return setMal(NO_EXISTE)
      setMal('')
      setInv(i)
      cambia({ modo: 'entrar', codigo, paso: b.modo === 'entrar' ? b.paso : null })
      setVista('bienvenida')
    } catch (x) { setMal(mensaje(x)) }
  }
  const abre = (d: Destino) => {
    setMal('')
    setCorrige(false)
    if (d === 'crear') { setInv(null); if (b.modo !== 'crear') cambia({ modo: 'crear', paso: null }) }
    setDestino(d)
    setVista(pideInstalar() && !enNavegador ? 'instalar' : d === 'recuperar' ? 'recuperar' : 'pasos')
  }
  const ve = (p: Paso, texto = '') => { setRegreso((r) => ({ texto, vez: texto ? r.vez + 1 : r.vez })); cambia({ paso: p }) }
  const sigue = () => {
    // Si solo vino a corregir algo, regresa directo al final.
    if (corrige) { setCorrige(false); ve({ n: 'plan' }) } else ve(pasos[at + 1])
  }
  const atras = () => {
    setCorrige(false)
    if (vista === 'pasos' && at > 0) return ve(pasos[at - 1])
    setVista((vista === 'pasos' || (vista === 'instalar' && destino === 'entrar')) && b.modo === 'entrar' && inv ? 'bienvenida' : 'puerta')
  }
  const agrega = (t: Tipo) => { setRegreso((r) => ({ ...r, texto: '' })); cambia({ tipos: [...b.tipos, t], paso: { n: 'meta', t } }) }

  const envia = async () => {
    const pendiente = pasos.map((p) => ({ p, f: revisa(p, b, inv) })).find((x) => x.f)
    if (pendiente) { setCorrige(true); return ve(pendiente.p, pendiente.f!.texto) }
    const creo = b.modo === 'crear'
    let codigo = b.codigo, llave: string
    try {
      if (creo) ({ codigo, llave } = await nube.llama('crear_grupo', { grupo: b.grupo.trim(), datos: arma(b) }))
      else ({ llave } = await nube.llama('entrar', { codigo_: codigo, datos: arma(b) }))
    } catch (x) {
      // Puede que sí haya entrado y solo se perdiera la respuesta. En ese caso nadie vio la llave: se saca otra.
      const e = await nube.estado().catch(() => null)
      if (!e) return falla(x)
      if (e.gente.find((g) => g.id === e.yo)?.nombre !== b.nombre.trim()) { olvida(); toast('Este aparato ya estaba en un grupo.'); return alEntrar() }
      codigo = e.grupo.codigo
      llave = await nube.llama('nueva_llave', {}).catch(() => '')
    }
    olvida()
    const yo = (await nube.estado().catch(() => null))?.yo
    if (yo) dejaTutorial(yo)
    if (foto) await subeCara(foto.blob)
    setFin({ llave, codigo, creo })
    setVista('lista')
  }
  const subeCara = async (cara: Blob) => {
    let ruta = ''
    try {
      const e = await nube.estado()
      if (!e) throw new Error('sin estado')
      const r = `${e.grupo.id}/${e.yo}/${crypto.randomUUID()}.jpg`
      await nube.sube(r, cara)
      ruta = r
      await nube.llama('poner_avatar', { archivo_: r })
    } catch (x) {
      console.error(x)
      if (ruta && x instanceof Aviso && x.juego) nube.quita([ruta]).catch(() => {})
      toast('Ya entraste, pero tu foto no subió. Ponla en Ajustes.')
    }
  }
  const falla = async (x: unknown) => {
    const t = mensaje(x)
    if (/código no existe|12 personas/.test(t)) { setMal(t); return setVista('puerta') }
    if (/tu nombre|ese nombre/.test(t)) {
      const i = b.modo === 'entrar' ? await nube.llama('invitacion', { codigo_: b.codigo }).catch(() => null) : null
      if (i) setInv(i)
      setCorrige(true)
      return ve({ n: 'nombre' }, t)
    }
    if (/nombre al grupo/.test(t)) { setCorrige(true); return ve({ n: 'grupo' }, t) }
    toast(t)
  }

  const conBarra = vista === 'instalar' || vista === 'recuperar' || vista === 'pasos'
  return <main className="app s-acceso k-campos" ref={caja}>
    {conBarra && <div className="bar"><button type="button" onClick={atras} aria-label="Regresar"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3L5 10l7 7" /></svg></button>
      {vista === 'pasos' && <><ol aria-hidden="true">{pasos.map((p, i) => <li key={`${p.n}-${p.t ?? ''}`} className={i <= at ? 'on' : ''} />)}</ol><p className="vh">Paso {at + 1} de {pasos.length}</p></>}</div>}
    {vista === 'cargando' && <div className="hey" role="status"><div className="five"><LosCinco animo="awake" /></div><p className="sub">Buscando a tu grupo…</p></div>}
    {vista === 'puerta' && <Puerta codigo={b.codigo} mal={mal} limpiaMal={() => setMal('')} busca={busca} abre={abre} />}
    {vista === 'bienvenida' && inv && <Bienvenida inv={inv} alSeguir={() => abre('entrar')} alCambiar={() => setVista('puerta')} />}
    {vista === 'instalar' && <Instalar destino={destino} codigo={b.codigo} alSeguir={() => { setEnNavegador(true); setVista(destino === 'recuperar' ? 'recuperar' : 'pasos') }} />}
    {vista === 'recuperar' && <Recuperar nube={nube} alEntrar={async () => { olvida(); await alEntrar() }} />}
    {vista === 'pasos' && <Pasos key={lugar} b={b} paso={paso} inv={inv} foto={foto} inicial={regreso.texto} cambia={cambia} ponFoto={(blob) => setFoto({ blob, url: URL.createObjectURL(blob) })} sigue={sigue} agrega={agrega} envia={envia} />}
    {vista === 'lista' && fin && <Lista {...fin} nombre={b.nombre.trim()} grupo={b.modo === 'crear' ? b.grupo.trim() : inv?.grupo ?? ''} alEntrar={alEntrar} />}
  </main>
}

function BotonInstalar() {
  const instala = useInstalar()
  return instala && <button type="button" className="btn quiet" onClick={() => void instala()}>Instalar la app</button>
}

function Puerta({ codigo, mal, limpiaMal, busca, abre }: { codigo: string; mal: string; limpiaMal: () => void; busca: (c: string) => Promise<void>; abre: (d: Destino) => void }) {
  const [x, setX] = useState(() => enBloques(codigo).join('-'))
  const [falta, setFalta] = useState('')
  const [va, setVa] = useState(false)
  const error = falta || mal
  const manda = async (e: FormEvent) => {
    e.preventDefault()
    if (va) return
    const c = limpia(x)
    if (c.length !== 8) return setFalta(c ? 'El código tiene 8 letras y números.' : 'Escribe el código que te mandaron.')
    setVa(true)
    await busca(c)
    setVa(false)
  }
  return <section className="step in">
    <div className="hey"><div className="five"><LosCinco /></div><h1 tabIndex={-1}>Cumple lo tuyo con tus amigos</h1><p className="sub">Tú pones la meta. El grupo y nosotros te ayudamos a no soltarla.</p></div>
    <form className="codigo" noValidate onSubmit={manda}><label className="l" htmlFor="a-codigo">Código de invitación</label>
      <input className="inp" id="a-codigo" value={x} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="8 letras y números" aria-invalid={!!error || undefined} aria-describedby="a-cod-err" onChange={(e) => { setX(e.target.value); setFalta(''); limpiaMal() }} />
      <p className="err" id="a-cod-err" role="status">{error}</p>
      <button className="btn" type="submit" disabled={va}>{va ? 'Buscando…' : 'Buscar mi grupo'}</button></form>
    <div className="otras"><button type="button" className="btn quiet" onClick={() => abre('crear')}>Crear un grupo</button><BotonInstalar /><button type="button" className="link" onClick={() => abre('recuperar')}>Ya juego en otro aparato</button></div>
  </section>
}

function Bienvenida({ inv, alSeguir, alCambiar }: { inv: Invitacion; alSeguir: () => void; alCambiar: () => void }) {
  const n = inv.gente.length, lleno = n >= 12
  return <section className="step in"><div className="hey"><div className="five"><LosCinco /></div>
    <h1 tabIndex={-1}>{inv.grupo} te invita a cumplir lo tuyo</h1><p className="sub">Tú pones la meta. El grupo y nosotros te ayudamos a no soltarla.</p>
    {n > 0 && <div className="avs" aria-hidden="true">{inv.gente.map((g) => <span key={g.color} className={`av c${g.color}`}><b>{inicialDe(g.nombre)}</b></span>)}</div>}
    <p className="sub">{lleno ? 'El grupo ya está lleno. Caben 12 personas.' : n ? `${quienes(inv.gente.map((g) => g.nombre))} ya ${n === 1 ? 'entró' : 'entraron'}.` : 'Todavía no entra nadie. Te toca abrir.'}</p></div>
    <div className="end otras">{!lleno && <button className="btn" type="button" onClick={alSeguir}>Le entro</button>}<BotonInstalar /><button type="button" className="link" onClick={alCambiar}>Tengo otro código</button></div></section>
}

function Recuperar({ nube, alEntrar }: { nube: Nube; alEntrar: () => Promise<void> }) {
  const [x, setX] = useState('')
  const [mal, setMal] = useState('')
  const [va, setVa] = useState(false)
  const manda = async (e: FormEvent) => {
    e.preventDefault()
    if (va) return
    const llave = limpia(x)
    if (llave.length !== 12) return setMal(llave ? 'La llave tiene 12 letras y números.' : 'Escribe tu llave.')
    setVa(true)
    try { await nube.llama('recuperar', { llave_: llave }) } catch (f) { setMal(mensaje(f)); setVa(false); return }
    await alEntrar()
  }
  return <form className="step in" noValidate onSubmit={manda}><div className="body"><h1 tabIndex={-1}>Entra con tu llave</h1><p className="sub intro">Es la que te dimos al entrar. Si no la guardaste, saca otra en Ajustes desde el aparato donde ya juegas.</p>
    <label className="l" htmlFor="a-llave">Tu llave</label><input className="inp" id="a-llave" value={x} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="12 letras y números" aria-invalid={!!mal || undefined} aria-describedby="a-llave-err" onChange={(e) => { setX(e.target.value); setMal('') }} />
    <p className="err" id="a-llave-err" role="status">{mal}</p></div><button className="btn end" type="submit" disabled={va}>{va ? 'Un momento…' : 'Entrar'}</button></form>
}

function Lista({ llave, codigo, creo, nombre, grupo, alEntrar }: { llave: string; codigo: string; creo: boolean; nombre: string; grupo: string; alEntrar: () => Promise<void> }) {
  return <section className="step in"><div className="body"><div className="hey corta"><div className="five"><LosCinco /></div><h1 tabIndex={-1}>¡Ya estás, {nombre}!</h1><p className="sub">Ya eres parte del grupo. Ahora te enseñamos a jugar.</p></div>
    {creo && <><h2 className="h">Invita a tu grupo</h2><div className="tarjeta"><p className="l centro">Código de {grupo}</p><Clave valor={codigo} /><BotonCompartir texto={textoInvitacion(grupo, codigo)}>Invitar</BotonCompartir><BotonCopiar texto={codigo}>Copiar código</BotonCopiar></div></>}
    <h2 className="h">Guarda tu llave</h2>
    {llave ? <><p className="sub intro">Con ella vuelves a entrar desde otro celular. No se la pases a nadie.{!esDemo && esIphone && !instalada() && ' Si luego agregas la app a tu inicio, te la va a pedir.'}</p><Llave llave={llave} /></> : <p className="sub intro">No pudimos enseñártela. Saca una en Ajustes para poder entrar desde otro celular.</p>}
    <div className="h"><BotonInstalar /></div></div>
    <div className="end"><Boton accion={alEntrar}>Entrar</Boton></div></section>
}
