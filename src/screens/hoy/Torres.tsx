import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { faltaHoy, metaPrincipal, useJuego } from '../../juego'
import type { Persona } from '../../api/tipos'
import { Fig, type Animo } from '../../ui/piezas'
import { cumplida, unidad, urge } from './cuentas'

/** El ranking. Cada quien va parado sobre su racha, de la más larga a la más corta. */
export function Torres({ miRacha, salta }: { /** La que se enseña: durante la celebración todavía no crece */ miRacha: number; salta: boolean }) {
  const { e } = useJuego()
  const caja = useRef<HTMLDivElement>(null)
  const mia = useRef<HTMLLIElement>(null)
  const racha = (p: Persona) => metaPrincipal(p)?.racha ?? 0
  const gente = [...e.gente].sort((a, b) => racha(b) - racha(a))
  const lugar = gente.findIndex((p) => p.id === e.yo)
  // Con más de cinco la fila se desliza. Al abrir, o si cambio de lugar, mi torre queda a la vista.
  useLayoutEffect(() => {
    const c = caja.current, t = mia.current
    if (c && t && c.scrollWidth > c.clientWidth) c.scrollLeft = t.offsetLeft - (c.clientWidth - t.offsetWidth) / 2
  }, [lugar, gente.length])

  // Hasta 21 crece como en el bosquejo. Con rachas más grandes todo se encoge parejo.
  const paso = Math.min(4.4, 100 / Math.max(1, ...gente.map(racha)))
  const alto = (n: number) => (n ? Math.round(80 + n * paso) : 40)
  const animo = (p: Persona): Animo => {
    const m = metaPrincipal(p)
    if (!m || urge(e, m)) return 'sleep'
    return !faltaHoy(e, m) && e.fotos.some((f) => f.tipo === 'meta' && f.meta === m.id && f.estado === 'vale' && (m.tipo === 'largo' ? f.dia >= e.lunes : f.dia === e.hoy)) ? 'happy' : 'awake'
  }
  const muchos = gente.length > 5
  return <>
    <div ref={caja} className={`fila ${muchos ? 'muchos' : ''}`} {...(muchos ? { role: 'region', tabIndex: 0, 'aria-label': 'Racha de cada quien, se desliza de lado' } : {})}>
      <ul className="stage" aria-label="Racha de cada quien">{gente.map((p) => {
        const yo = p.id === e.yo, m = metaPrincipal(p), n = yo ? miRacha : racha(p)
        const espera = yo && m && e.fotos.some((f) => f.tipo === 'meta' && f.meta === m.id && f.estado === 'espera')
        const tope = yo && m && (urge(e, m) || espera)
        return <li key={p.id} ref={yo ? mia : undefined} className={`t c${p.color}`}>
          <Fig p={p} animo={yo && salta ? 'happy' : animo(p)} salta={yo && salta} />
          {tope && <span className="cap" aria-hidden="true"><b>{n + 1}</b></span>}
          <div className="tw" style={{ '--h': `${alto(n)}px` } as CSSProperties}>
            {n > 0 && <><b className={`n ${n > 99 ? 'tres' : ''}`}>{n}</b><span className="u">{unidad(m, n)}</span></>}
            <span className="nm">{yo ? 'Tú' : p.nombre}</span>
            {n === 0 && <span className="vh">Todavía sin racha.</span>}
            {m && urge(e, m) && <span className="vh">{m.tipo === 'largo' ? 'Falta su foto de esta semana.' : 'Falta la foto de hoy.'}</span>}
            {m && cumplida(e, m) && <span className="vh">Semana cumplida.</span>}
          </div>
        </li>
      })}</ul>
      <div className="floor" />
    </div>
  </>
}
