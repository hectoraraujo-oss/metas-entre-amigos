// La colección, los paquetes y los golpes.
import { useState } from 'react'
import './Cartas.css'
import { persona, plural, useJuego } from '../juego'
import type { Carta } from '../api/tipos'
import { Av, Boton, Bug, Hoja, Monedas } from '../ui/piezas'
import { FICHAS, Kard } from './cartas/Kard'
import { Paquete } from './cartas/Paquete'
import { Detalle, golpeTexto } from './cartas/Detalle'

const PRECIO = 300, POR_FOTO = 50
const TIPOS = [
  { ataca: false, titulo: 'Te salvan', texto: 'Para cuando la semana se te viene encima.' },
  { ataca: true, titulo: 'Con giribilla', texto: 'Para fregar a tus amigos. Nunca le quitan la racha a nadie.' },
]
const LEIDO = 'cartas-como-se-consiguen'
const yaLeyo = () => { try { return localStorage.getItem(LEIDO) === '1' } catch { return true } }
const marcaLeido = () => { try { localStorage.setItem(LEIDO, '1') } catch { /* sin almacenamiento no se vuelve a abrir sola */ } }

export function Cartas() {
  const { e, haz, toast } = useJuego()
  const [abriendo, setAbriendo] = useState<string | null>(null)
  const [viendo, setViendo] = useState<{ id: Carta; objetivo: string | null } | null>(null)
  const [como, setComo] = useState(false)
  const [masGolpes, setMasGolpes] = useState(false)

  const cerrados = e.paquetes.filter((p) => !p.abierto)
  const siguientes = cerrados.filter((p) => p.id !== abriendo)
  const descubiertas = FICHAS.filter((c) => e.vistas.includes(c.id)).length
  const listas = FICHAS.reduce((n, c) => n + (e.cartas[c.id] ?? 0), 0)
  const activos = e.golpes.filter((g) => g.activo && g.para === e.yo)
  const golpes = e.golpes.filter((g) => !activos.includes(g))
  const golpesVe = masGolpes ? golpes : golpes.slice(0, 2)

  const comprado = e.paquetes.some((p) => p.motivo === 'compra' && p.lunes === e.lunes)
  const faltan = PRECIO - e.monedas

  const venganza = (de: string) => {
    const c = FICHAS.find((x) => x.ataca && x.id !== 'robo' && e.cartas[x.id]) ?? FICHAS.find((x) => x.ataca && e.cartas[x.id])
    if (c) setViendo({ id: c.id, objetivo: de }); else toast('No te quedan cartas con giribilla.')
  }

  return <main className="app s-cartas">
    <div className="top"><p>Semana {e.grupo.semana} de 4</p><Monedas /></div>
    <h1>Tus cartas</h1>
    <p className="sub">Descubriste {descubiertas} de {FICHAS.length}. {listas ? `Tienes ${plural(listas, 'lista', 'listas')} para usar.` : 'No tienes ninguna lista.'}</p>
    <div className="prog" aria-hidden="true"><i style={{ transform: `scaleX(${descubiertas / FICHAS.length})` }} /></div>

    {cerrados.length > 0 && <div className="nuevo">
      <Bug k="libro" animo="happy" />
      <div><h2>{cerrados.length === 1 ? 'Tienes un paquete' : `Tienes ${cerrados.length} paquetes`}</h2><p>{cerrados.length > 1 ? 'Trae una carta cada uno.' : cerrados[0].motivo === 'plan' ? 'Por cumplir todo tu plan.' : cerrados[0].motivo === 'regreso' ? 'Por haber regresado.' : 'El que compraste sigue cerrado.'}</p></div>
      <button type="button" className="btn" onClick={() => setAbriendo(cerrados[0].id)}>{cerrados.length === 1 ? 'Abrir mi paquete' : 'Abrir el primero'}</button>
    </div>}

    {activos.map((g) => { const p = persona(e, g.de), t = golpeTexto(e, g); return <div className="golpe" key={g.id}>
      {p && <Av p={p} />}
      <div><h2>{t.titulo.slice(0, -1)}</h2>
        {g.carta === 'peso' ? <p>Tu próxima foto va así: <mark>{g.texto}</mark></p> : <p>{t.detalle}</p>}
        <p className="kd">{g.carta === 'peso' ? 'Si no lo haces, tu foto cuenta igual, pero sin monedas.' : 'Tu foto cuenta igual.'} Tu racha no corre peligro.</p></div>
      {p && <button type="button" className="btn" onClick={() => venganza(p.id)}>Me la va a pagar</button>}
    </div> })}

    {golpes.length > 0 && <section className="hits"><h2>Últimos golpes</h2>
      <ul>{golpesVe.map((g) => { const p = persona(e, g.de), t = golpeTexto(e, g); return <li key={g.id}>{p ? <Av p={p} /> : <span />}<p><b>{t.titulo}</b> {t.detalle}</p></li> })}</ul>
      {golpes.length > 2 && <button type="button" className="link" aria-expanded={masGolpes} onClick={() => setMasGolpes(!masGolpes)}>{masGolpes ? 'Ver menos' : `Ver ${golpes.length === 3 ? 'el otro' : `los otros ${golpes.length - 2}`}`}</button>}
    </section>}

    {TIPOS.map((t) => <section className="kind" key={t.titulo}><h2>{t.titulo}</h2><p className="kd">{t.texto}</p>
      <div className="grid">{FICHAS.filter((c) => c.ataca === t.ataca).map((c) => { const vista = e.vistas.includes(c.id); return <Kard key={c.id} c={c} vista={vista} listas={e.cartas[c.id] ?? 0} onClick={() => (vista ? setViendo({ id: c.id, objetivo: null }) : toast('Todavía no te sale.'))} /> })}</div>
    </section>)}

    <section className="buy"><h2>Un paquete, una carta</h2>
      <p>{comprado ? 'Ya compraste el de esta semana. Es uno por semana.' : faltan > 0 ? `Cuesta ${PRECIO} y te faltan ${plural(faltan, 'moneda', 'monedas')}. ${Math.ceil(faltan / POR_FOTO) === 1 ? 'Es una foto validada' : `Son ${Math.ceil(faltan / POR_FOTO)} fotos validadas`}.` : `Te cuesta ${PRECIO} monedas. Máximo uno por semana.`}</p>
      <Boton disabled={comprado || faltan > 0} accion={async () => { const r = await haz('comprar_paquete', {}); if (r.ok) setAbriendo(r.r) }}>{comprado ? 'Vuelve el lunes' : `Comprar por ${PRECIO}`}</Boton>
    </section>
    <button type="button" className="link" onClick={() => setComo(true)}>Cómo se consiguen</button>

    <Hoja abierta={!!viendo} alCerrar={() => setViendo(null)} clase="det">
      {viendo && <Detalle key={viendo.id} {...viendo} alCerrar={() => setViendo(null)} />}
    </Hoja>
    <Hoja abierta={como} alCerrar={() => setComo(false)} titulo="Cómo se consiguen" cerrar="Entendido">
      <ul className="ways"><li><b>Cumple tu plan</b><span>Cada semana que lo cierras completo, un paquete.</span></li><li><b>Regresa</b><span>Si te fuiste y volviste, también hay paquete.</span></li><li><b>El voto del mes</b><span>El grupo escoge quién avanzó más y qué carta le regala.</span></li><li><b>Cómpralo</b><span>Cuesta {PRECIO} monedas. Máximo uno por semana.</span></li></ul>
    </Hoja>
    {abriendo && <Paquete key={abriendo} id={abriendo} quedan={siguientes.length} alSiguiente={() => setAbriendo(siguientes[0]?.id ?? null)} alCerrar={(abrio) => { setAbriendo(null); if (abrio && !yaLeyo()) { marcaLeido(); setComo(true) } }} />}
  </main>
}
