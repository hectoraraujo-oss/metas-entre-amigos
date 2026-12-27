import { plural, useJuego } from '../../juego'
import { Boton, LosCinco } from '../../ui/piezas'
import { comparte, textoInvitacion } from '../acceso/compartir'

/** La racha de todos, o la invitación a proponer una. */
export function DeTodos() {
  const { e } = useJuego()
  if (e.gente.length < 3) return null
  const c = e.comunes.find((x) => x.estado === 'activa')
  if (!c) {
    const n = e.comunes.filter((x) => x.estado === 'propuesta').length, rota = e.comunes.some((x) => x.estado === 'rota')
    return <a className="link invita" href="#grupo">{n ? `Hay ${plural(n, 'propuesta', 'propuestas')} para la racha de todos. Ve a votar` : rota ? 'Se rompió la racha de todos. ¿Empiezan otra?' : '¿Y si hacen una racha entre todos? Propón la primera'}</a>
  }
  const dentro = c.gente.includes(e.yo)
  const yoFalto = dentro && !c.desde_manana && c.mia === null
  // Solo cuántos: con nombres se podría deducir quién cayó.
  const otros = c.gente.length - c.empiezan_manana.length - c.cuantos - (yoFalto ? 1 : 0)
  const faltan = yoFalto ? (otros > 0 ? `Faltas tú y ${otros} más.` : 'Solo faltas tú.') : otros > 0 ? `${otros === 1 ? 'Falta' : 'Faltan'} ${otros}.` : 'Ya contestaron todos.'
  return <a className="all" href="#grupo"><b>{c.dias}</b><span><strong>{c.titulo}</strong>Racha de todos. {c.cayo_alguien ? `Alguien cayó hoy. ${c.vidas === 1 ? 'Queda 1 vida' : `Quedan ${c.vidas} vidas`}. ` : ''}{faltan}{!dentro && ' Tú todavía no entras.'}{dentro && c.desde_manana && ' Tú empiezas mañana.'}</span></a>
}

/** Todavía no hay con quién jugar. */
export function Invita() {
  const { e, toast } = useJuego()
  const manda = async () => {
    const r = await comparte(textoInvitacion(e.grupo.nombre, e.grupo.codigo))
    if (r !== 'listo') toast(r === 'copiado' ? 'Copiado. Pégalo en su chat.' : `No se pudo. El código es ${e.grupo.codigo}.`)
  }
  return <section className="solo" aria-labelledby="hoy-solo">
    <div className="cinco"><LosCinco animo="awake" /></div>
    <h2 id="hoy-solo">Falta tu gente</h2>
    <p>Ellos validan tus fotos y te ayudan a salvar la racha. Pásales el código de {e.grupo.nombre}.</p>
    <p className="codigo">{e.grupo.codigo}</p>
    <Boton accion={manda}>Compartir la invitación</Boton>
  </section>
}
