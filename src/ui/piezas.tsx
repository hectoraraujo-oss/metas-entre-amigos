// Piezas que comparten todas las pantallas. El look sale del bosquejo aprobado.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import dibujos from './dibujos.json'
import { useJuego } from '../juego'
import type { Bicho, Foto, Persona } from '../api/tipos'
import { achica } from './fotos'

export type Animo = 'awake' | 'happy' | 'sad' | 'sleep' | 'evil'
export const BICHOS: Bicho[] = ['guitarra', 'lapiz', 'pesa', 'reloj', 'libro']

/** Un personaje del universo. No son de nadie: ayudan a todos. */
export function Bug({ k, animo = 'awake', className = '', style }: { k: Bicho; animo?: Animo; className?: string; style?: CSSProperties }) {
  return <svg className={`bug ${k} ${className}`} data-mood={animo} viewBox="-6 -22 132 172" aria-hidden="true" style={style} dangerouslySetInnerHTML={{ __html: dibujos[k] }} />
}
export const LosCinco = ({ animo = 'happy' }: { animo?: Animo }) => <>{BICHOS.map((k) => <Bug key={k} k={k} animo={animo} />)}</>

/** Liga temporal de una foto. null mientras carga, false si ya no está. */
export function useLiga(ruta: string | null) {
  const { nube } = useJuego()
  const [s, setS] = useState<{ ruta: string; url: string | false } | null>(null)
  useEffect(() => {
    if (!ruta) return
    let vivo = true
    nube.liga(ruta).then((url) => vivo && setS({ ruta, url }), () => vivo && setS({ ruta, url: false }))
    return () => { vivo = false }
  }, [ruta, nube])
  if (!ruta) return false
  return s?.ruta === ruta ? s.url : null
}

/** Foto de perfil, o la inicial si no ha puesto. */
export function Av({ p, style }: { p: Persona; style?: CSSProperties }) {
  const url = useLiga(p.avatar)
  return <span className={`av c${p.color} ${url ? 'has' : ''}`} style={{ ...style, backgroundImage: url ? `url("${url}")` : undefined }}><b aria-hidden={!!url}>{p.nombre[0].toUpperCase()}</b></span>
}

/** La foto de alguien con brazos y piernas. Con onClick es botón. */
export function Fig({ p, animo = 'awake', salta, onClick, etiqueta, style }: { p: Persona; animo?: Animo; salta?: boolean; onClick?: () => void; etiqueta?: string; style?: CSSProperties }) {
  const cont = <><svg className="bug" viewBox="-6 -22 132 172" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dibujos.foto }} /><Av p={p} /></>
  const clase = `fig c${p.color} ${salta ? 'jump' : ''}`
  return onClick ? <button type="button" className={clase} data-mood={animo} onClick={onClick} aria-label={etiqueta} style={style}>{cont}</button> : <div className={clase} data-mood={animo} style={{ cursor: 'default', ...style }}>{cont}</div>
}

/** Una foto subida, con su estampa si ya la validaron. */
export function Imagen({ f, alt, estampa = true }: { f: Foto; alt: string; estampa?: boolean }) {
  const url = useLiga(f.archivo)
  return <>
    {url ? <img src={url} alt={alt} draggable={false} /> : <span className="sinfoto">{url === false ? 'Esta foto ya no está' : ''}</span>}
    {estampa && f.estado === 'vale' && f.estampa && <span className="st" style={{ '--x': `${f.x ?? 72}%`, '--y': `${f.y ?? 28}%` } as CSSProperties}><Bug k={f.estampa} animo="happy" /></span>}
  </>
}

/** Hoja que sale de abajo. Se cierra con Escape, tocando afuera o con su botón. */
export function Hoja({ abierta, alCerrar, titulo, children, clase = '', cerrar = 'Cerrar' }: { abierta: boolean; alCerrar: () => void; titulo?: string; children: ReactNode; clase?: string; /** '' quita el botón */ cerrar?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (abierta && !d.open) d.showModal(); if (!abierta && d.open) d.close() }, [abierta])
  return <dialog ref={ref} className={clase} aria-label={titulo} onClose={alCerrar} onClick={(e) => { if (e.target === ref.current) alCerrar() }}>
    {abierta && <div className="stack">{titulo && <h2>{titulo}</h2>}{children}{cerrar && <button type="button" className="btn quiet" onClick={alCerrar}>{cerrar}</button>}</div>}
  </dialog>
}

/** Celebración a pantalla completa. */
export function Fiesta({ titulo, texto, alCerrar, boton = 'Seguir', arriba }: { titulo: string; texto: string; alCerrar: () => void; boton?: string; arriba?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current!.showModal() }, [])
  return <dialog ref={ref} className="win" aria-label={titulo} onClose={alCerrar}><div className="in">{arriba ?? <div className="five"><LosCinco /></div>}<h2>{titulo}</h2><p>{texto}</p><button type="button" className="btn" onClick={() => ref.current!.close()}>{boton}</button></div></dialog>
}

/** Botón que espera a que termine su acción para no mandarla dos veces. */
export function Boton({ accion, children, clase = 'btn', disabled, espera = 'Un momento…' }: { accion: () => Promise<unknown> | void; children: ReactNode; clase?: string; disabled?: boolean; espera?: string }) {
  const [va, setVa] = useState(false)
  const vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  return <button type="button" className={clase} disabled={disabled || va} onClick={async () => { setVa(true); try { await accion() } finally { if (vivo.current) setVa(false) } }}>{va ? espera : children}</button>
}

/** Escoger foto, verla y mandarla. En el celular el sistema ofrece cámara o galería. */
export function SubirFoto({ abierta, alCerrar, titulo, nota, alMandar, boton = 'Subir esta' }: { abierta: boolean; alCerrar: () => void; titulo: string; nota?: ReactNode; alMandar: (foto: Blob) => Promise<boolean>; boton?: string }) {
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [mal, setMal] = useState('')
  const limpia = () => { setFoto((f) => { if (f) URL.revokeObjectURL(f.url); return null }); setMal('') }
  const cierra = () => { limpia(); alCerrar() }
  const elige = <input className="vh" type="file" accept="image/*" onChange={async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try { const blob = await achica(f); limpia(); setFoto({ blob, url: URL.createObjectURL(blob) }) } catch { setMal('No pude abrir esa foto. Prueba con otra.') }
  }} />
  return <Hoja abierta={abierta} alCerrar={cierra} titulo={titulo} cerrar="Todavía no">
    {nota}
    {foto && <img className="previa" src={foto.url} alt="La foto que vas a subir" />}
    {foto ? <><Boton espera="Subiendo…" accion={async () => { if (await alMandar(foto.blob)) cierra() }}>{boton}</Boton><label className="btn quiet">Cambiar foto{elige}</label></> : <label className="btn">Tomar o elegir foto{elige}</label>}
    <p className="err" role="status">{mal}</p>
  </Hoja>
}

export const Monedas = () => { const { e } = useJuego(); return <p className="coins"><b>{e.monedas}</b> monedas</p> }
