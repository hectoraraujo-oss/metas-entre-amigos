import { useEffect, useRef, useState } from 'react'
import { comoLlamar, nombreDia, persona, useJuego } from '../../juego'
import type { Foto } from '../../api/tipos'
import { Av, Imagen } from '../../ui/piezas'

const PRIMERAS = 30

/** Qué forma lleva cada foto para que tres columnas siempre cierren parejas, sean las que sean. */
export function formas(n: number): string[] {
  if (n === 1) return ['todo']
  if (n === 2) return ['big', 'alto']
  const f = Array<string>(n).fill('')
  f[0] = 'big'
  const sobran = (n - 3) % 3
  if (sobran === 2) f[n - 2] = 'wide'
  if (sobran === 1) { if (n === 4) f[3] = 'franja'; else { f[n - 4] = 'wide'; f[n - 1] = 'wide' } }
  return f
}

/** Pide la imagen hasta que está cerca de verse. */
function Perezosa({ f }: { f: Foto }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [cerca, setCerca] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver((x) => { if (x.some((y) => y.isIntersecting)) { setCerca(true); o.disconnect() } }, { rootMargin: '500px 0px' })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  return <span className="img" ref={ref}>{cerca && <Imagen f={f} alt="" />}</span>
}

export function Mosaico({ fotos, alVer }: { fotos: Foto[]; alVer: (id: string) => void }) {
  const { e } = useJuego()
  const [todas, setTodas] = useState(false)
  const ve = todas ? fotos : fotos.slice(0, PRIMERAS)
  const forma = formas(ve.length)
  return <>
    <ul className="mos">{ve.map((f, i) => {
      const p = persona(e, f.de)
      return <li key={f.id} className={forma[i]}><button type="button" onClick={() => alVer(f.id)} aria-label={`Foto de ${comoLlamar(e, f.de)}, ${nombreDia(f.dia)}${f.estado === 'espera' ? ', en espera' : ''}`}>
        <Perezosa f={f} />{p && <Av p={p} />}{f.estado === 'espera' && <span className="esp">En espera</span>}
      </button></li>
    })}</ul>
    {ve.length < fotos.length && <button type="button" className="btn quiet mas" onClick={() => setTodas(true)}>Ver las {fotos.length} fotos</button>}
  </>
}
