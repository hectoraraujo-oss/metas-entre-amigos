import { useState, type ReactNode } from 'react'
import { comoLlamar, enLista, persona, plural, useJuego } from '../../juego'
import type { Bicho, Rescate } from '../../api/tipos'
import { Av, Boton, Bug, type Animo } from '../../ui/piezas'
import { enPeligro, plazo, porPoner } from './cuentas'
import { PonSemana } from './PonSemana'

const Cara = ({ k, animo, titulo, children }: { k: Bicho; animo: Animo; titulo: string; children: ReactNode }) => <><Bug k={k} animo={animo} /><span><strong>{titulo}</strong>{children}</span></>

const MIO: Record<Rescate['estado'], string> = {
  votando: 'El grupo está decidiendo tu condición.', oferta: 'Ya hay condición. ¿Le entras?', aceptado: 'Ya le entraste. Falta tu prueba.',
  prueba: 'Tu prueba está en espera.', solo_carta: 'Ya usaste tu rescate del mes. Solo la salva una carta.', salvado: '', perdido: '',
}

/** Una racha en juego. Es lo único que va antes del ranking: se resuelve hoy o se pierde. */
export function Urgente() {
  const { e, yo } = useJuego()
  const mios = e.rescates.filter((r) => r.de === e.yo && enPeligro(r))
  const ajenos = e.rescates.filter((r) => r.de !== e.yo && r.estado === 'votando' && persona(e, r.de))
  if (!mios.length && !ajenos.length) return null
  return <div className="avisos">
    {mios.map((r) => <a key={r.id} className="aviso fuerte" href={`#racha/${r.id}`}><Cara k="reloj" animo={r.estado === 'prueba' ? 'awake' : 'sad'} titulo={`Tu racha de ${r.racha} está en peligro`}>{yo.metas.find((m) => m.id === r.meta)?.titulo}. {r.estado === 'aceptado' ? `Sube tu prueba. Tienes hasta ${plazo(e, r.hasta)}.` : MIO[r.estado]}</Cara></a>)}
    {ajenos.map((r) => {
      const vote = r.propuestas.some((p) => p.votos.includes(e.yo)), nombre = comoLlamar(e, r.de)
      return <a key={r.id} className="aviso" href={`#racha/${r.id}`}><Cara k="pesa" animo={vote ? 'awake' : 'sad'} titulo={vote ? `Ya votaste por ${nombre}` : `${nombre} te necesita`}>{vote ? 'Mira cómo va la votación.' : `Ponle una condición para que no pierda su racha de ${r.racha}.`}</Cara></a>
    })}
  </div>
}

/** Lo demás que pide respuesta, debajo del botón de subir foto. */
export function Avisos() {
  const { e, yo, haz } = useJuego()
  const [poner, setPoner] = useState<string | null>(null)
  const semanas = porPoner(e, yo)
  const retos = e.retos.filter((r) => r.para === e.yo && r.estado === 'lanzado')
  const paquetes = e.paquetes.filter((p) => !p.abierto).length
  const cierre = e.cierre && !e.cierre.gano && !e.cierre.mi_voto && e.gente.length > 1
  const recados = e.recados.filter((r) => !r.visto)
  const abierta = yo.metas.find((m) => m.id === poner)
  if (!semanas.length && !retos.length && !paquetes && !cierre && !recados.length && !abierta) return null
  return <div className="avisos">
    {semanas.map((m) => <button key={m.id} type="button" className="aviso" onClick={() => setPoner(m.id)}><Cara k="lapiz" animo="awake" titulo={m.tipo === 'largo' ? '¿Qué avanzas esta semana?' : 'Confirma tu semana'}>{m.titulo}</Cara></button>)}
    {retos.length > 0 && <a className="aviso" href="#retos"><Cara k="guitarra" animo="evil" titulo={retos.length === 1 ? `${comoLlamar(e, retos[0].de)} te retó` : `Tienes ${retos.length} retos`}>{retos.length === 1 ? `${retos[0].texto}, por ${retos[0].monedas} monedas.` : `De ${enLista([...new Set(retos.map((r) => comoLlamar(e, r.de)))])}.`}</Cara></a>}
    {paquetes > 0 && <a className="aviso" href="#cartas"><Cara k="libro" animo="happy" titulo={paquetes === 1 ? 'Tienes un paquete' : `Tienes ${paquetes} paquetes`}>Ábrelo y ve qué carta te tocó.</Cara></a>}
    {cierre && <a className="aviso" href="#cierre"><Cara k="reloj" animo="happy" titulo="Ya cerró el mes">Mira cómo les fue y vota por quien más avanzó.</Cara></a>}
    {recados.length > 0 && <div className="recados">
      <strong>{recados.length === 1 ? 'Te escribieron' : `Tienes ${plural(recados.length, 'mensaje', 'mensajes')}`}</strong>
      <ul>{recados.map((r) => { const p = persona(e, r.de); return <li key={r.id}>{p && <Av p={p} />}<p><b>{comoLlamar(e, r.de)}</b><br />{r.texto}</p></li> })}</ul>
      <Boton clase="btn quiet" accion={() => haz('ver_recados', {})}>Ya los leí</Boton>
    </div>}
    {abierta && <PonSemana key={abierta.id} m={abierta} alCerrar={() => setPoner(null)} />}
  </div>
}
