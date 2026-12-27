// Controles que comparten Acceso y Ajustes.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Tipo } from '../../api/tipos'
import { comparte, copia, enBloques, sePuedeCompartir } from './compartir'
import { COPIA } from './textos'
import './campos.css'

export function Opcion({ marcada, alTocar, titulo, nota, palomita = true }: { marcada: boolean; alTocar: () => void; titulo: string; nota?: string; palomita?: boolean }) {
  return <button className="opt" type="button" aria-pressed={marcada} onClick={alTocar}>{palomita && <i className="ck" />}<b>{titulo}</b>{nota && <span>{nota}</span>}</button>
}

export function Dial({ valor, min, max, unidad, etiqueta, puntas, alCambiar }: { valor: number; min: number; max: number; unidad: string; etiqueta: string; puntas: [string, string]; alCambiar: (n: number) => void }) {
  return <div className="dial">
    <p className="num" aria-hidden="true"><b>{valor}</b>{unidad}</p>
    <input type="range" min={min} max={max} step={1} value={valor} aria-label={etiqueta} aria-valuetext={`${valor} ${unidad}`} onChange={(e) => alCambiar(Number(e.target.value))} />
    <div className="ends" aria-hidden="true"><span>{puntas[0]}</span><span>{puntas[1]}</span></div>
  </div>
}

export function Dias({ dias, alCambiar }: { dias: number; alCambiar: (n: number) => void }) {
  return <div className="days" role="group" aria-label="Días a la semana">
    <button type="button" aria-label="Un día menos" disabled={dias <= 1} onClick={() => alCambiar(dias - 1)}>−</button>
    <output aria-live="polite"><b>{dias}</b> <span>{dias === 1 ? 'día' : 'días'}</span></output>
    <button type="button" aria-label="Un día más" disabled={dias >= 7} onClick={() => alCambiar(dias + 1)}>+</button>
  </div>
}

/** Texto corto en una caja de varias líneas. Enter manda la forma. */
export function Caja({ id, etiqueta, valor, alCambiar, max = 70, ejemplo, mal, error, enfoca }: { id: string; etiqueta: string; valor: string; alCambiar: (x: string) => void; max?: number; ejemplo?: string; mal?: boolean; /** id del mensaje de error */ error?: string; enfoca?: boolean }) {
  return <div className="campo"><label className="l" htmlFor={id}>{etiqueta}</label><textarea className="inp" id={id} maxLength={max} placeholder={ejemplo} value={valor} autoFocus={enfoca} aria-invalid={mal || undefined} aria-describedby={error}
    onChange={(e) => alCambiar(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} /></div>
}

export function Prueba({ id, tipo, valor, opciones, alCambiar, mal, error }: { id: string; tipo: Tipo; valor: string; opciones: string[]; alCambiar: (x: string) => void; mal?: boolean; error?: string }) {
  return <div className={`campo ${tipo === 'largo' ? 'long' : ''}`}><label className="l" htmlFor={id}>Tu prueba</label>
    <input className="inp" id={id} maxLength={50} autoComplete="off" placeholder="Elige una o escríbela" value={valor} aria-invalid={mal || undefined} aria-describedby={error} onChange={(e) => alCambiar(e.target.value)} />
    <div className="chips">{opciones.map((x) => <button key={x} type="button" aria-pressed={valor === x} onClick={() => alCambiar(x)}>{x}</button>)}</div></div>
}

export const Etiqueta = ({ tipo }: { tipo: Tipo }) => <p className={`tag ${tipo === 'largo' ? 'azul' : ''}`}>{COPIA[tipo].nombre}</p>

/** El botón mismo dice cómo salió. Un aviso flotante quedaría tapado por las hojas. */
function useAviso() {
  const [dice, setDice] = useState('')
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(reloj.current), [])
  return [dice, (x: string) => { clearTimeout(reloj.current); setDice(x); reloj.current = setTimeout(() => setDice(''), 2400) }] as const
}
export function BotonCopiar({ texto, children, clase = 'btn quiet' }: { texto: string; children: ReactNode; clase?: string }) {
  const [dice, di] = useAviso()
  return <button type="button" className={clase} onClick={async () => di((await copia(texto)) ? 'Listo, copiado' : 'No se pudo copiar')}><span aria-live="polite">{dice || children}</span></button>
}
export function BotonCompartir({ texto, children, clase = 'btn' }: { texto: string; children: ReactNode; clase?: string }) {
  const [dice, di] = useAviso()
  return <button type="button" className={clase} onClick={async () => { const r = await comparte(texto); if (r !== 'listo') di(r === 'copiado' ? 'Listo, copiado' : 'No se pudo compartir') }}><span aria-live="polite">{dice || children}</span></button>
}

/** Código o llave en bloques de cuatro, fácil de leer en voz alta. */
export const Clave = ({ valor }: { valor: string }) => <p className="clave" aria-label={[...valor].join(' ')} role="img">{enBloques(valor).map((x, i) => <span key={i} aria-hidden="true">{x}</span>)}</p>

export function Llave({ llave }: { llave: string }) {
  const escrita = enBloques(llave).join('-')
  return <div className="tarjeta"><Clave valor={llave} />
    <div className="pares"><BotonCopiar texto={escrita}>Copiar</BotonCopiar>{sePuedeCompartir() && <BotonCompartir clase="btn quiet" texto={`Mi llave de Metas: ${escrita}`}>Mandármela</BotonCompartir>}</div></div>
}
