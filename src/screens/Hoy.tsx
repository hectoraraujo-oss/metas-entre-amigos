import { useEffect, useRef, useState } from 'react'
import { metaPrincipal, nombreDia, useJuego } from '../juego'
import { Av, Fiesta, Monedas } from '../ui/piezas'
import { Avisos, Urgente } from './hoy/Avisos'
import { nombreDe, titular, van } from './hoy/cuentas'
import { Fotos } from './hoy/Fotos'
import { DeTodos, Invita } from './hoy/Grupal'
import { guarda, lee } from './hoy/memoria'
import { EstaSemana, Empujon } from './hoy/Semana'
import { Subir } from './hoy/Subir'
import { Torres } from './hoy/Torres'
import './Hoy.css'

/** Fotos mías que ya contaron y que no he celebrado en este aparato. */
function usePorCelebrar() {
  const { e } = useJuego()
  const clave = `metas-celebradas-${e.yo}`
  const fotos = e.fotos.filter((f) => f.de === e.yo && f.tipo === 'meta' && f.estado === 'vale')
  // Una Mordida se gasta justo cuando cuenta una foto. Recordarlas dice si esta vez hubo monedas.
  const mordidas = e.golpes.filter((g) => g.para === e.yo && g.carta === 'mordida' && !g.activo)
  const ids = () => [...fotos, ...mordidas].map((x) => x.id)
  // La primera vez en un aparato todo lo anterior se da por visto.
  const [vistas, setVistas] = useState(() => lee(clave) ?? ids())
  useEffect(() => { guarda(clave, vistas) }, [clave, vistas])
  return { fotos: fotos.filter((f) => !vistas.includes(f.id)), mordidas: mordidas.filter((g) => !vistas.includes(g.id)), marca: () => setVistas(ids()) }
}

export function Hoy() {
  const { e, yo } = useJuego()
  const { fotos, mordidas, marca } = usePorCelebrar()
  const [salta, setSalta] = useState(false)
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(reloj.current), [])

  const m = metaPrincipal(yo)
  // La torre crece al cerrar la celebración, para que se vea.
  const racha = Math.max(0, (m?.racha ?? 0) - fotos.filter((f) => f.meta === m?.id).length)
  const { h, s } = titular(e, yo, racha)
  const dia = nombreDia(e.hoy)

  const cierra = () => {
    marca()
    scrollTo(0, 0)
    setSalta(true)
    clearTimeout(reloj.current)
    reloj.current = setTimeout(() => setSalta(false), 1000)
  }
  const texto = () => {
    const f = fotos[0], meta = fotos.length === 1 ? yo.metas.find((x) => x.id === f.meta) : m
    const gana = 50 * (fotos.filter((x) => x.peso_ok !== false).length - mordidas.length)
    return [
      fotos.length > 1 ? `Contaron ${fotos.length} fotos tuyas.` : f.quien ? `${nombreDe(e, f.quien)} la validó.` : f.estampa ? 'Alguien que ya no está la validó.' : 'Pasó el día y contó sola.',
      meta?.racha ? `${van(meta, meta.racha)}.` : '',
      fotos.some((x) => x.peso_ok === false) ? 'Sin hacer lo del peso no hay monedas.' : '',
      ...mordidas.map((g) => `${nombreDe(e, g.de)} se quedó con 50 monedas por su Mordida.`),
      gana > 0 ? `Ganaste ${gana} monedas.` : '',
    ].filter(Boolean).join(' ')
  }

  return <main className="app s-hoy">
    <div className="top"><p>{dia[0].toUpperCase() + dia.slice(1)}, semana {e.grupo.semana} de 4</p><div className="yo"><Monedas /><a href="#ajustes" aria-label="Tu perfil y ajustes"><Av p={yo} /></a></div></div>
    <h1>{h}</h1>
    <p className="sub">{s}</p>
    <Urgente />
    <Torres miRacha={racha} salta={salta} />
    <Subir />
    <Avisos />
    {e.gente.length === 1 && <Invita />}
    <DeTodos />
    <Fotos />
    <EstaSemana />
    <Empujon />
    {fotos.length > 0 && <Fiesta titulo="¡Sí cuenta!" texto={texto()} alCerrar={cierra} />}
  </main>
}
