import type { Bicho, Carta } from '../../api/tipos'
import { Bug, type Animo } from '../../ui/piezas'

export interface Ficha { id: Carta; ataca: boolean; k: Bicho; animo: Animo; deep?: boolean; nombre: string; hace: string }
export const FICHAS: Ficha[] = [
  { id: 'salvar', ataca: false, k: 'pesa', animo: 'happy', nombre: 'Salvar racha', hace: 'Te libra de la condición del grupo.' },
  { id: 'pausar', ataca: false, k: 'reloj', animo: 'sleep', nombre: 'Pausar racha', hace: 'Le quita un día a tu plan de esta semana.' },
  { id: 'extra', ataca: false, k: 'reloj', animo: 'awake', deep: true, nombre: 'Tiempo extra', hace: 'Tu foto de hoy vale hasta mañana a mediodía.' },
  { id: 'robo', ataca: true, k: 'libro', animo: 'evil', nombre: 'Ratero', hace: 'Le robas una carta a alguien.' },
  { id: 'peso', ataca: true, k: 'pesa', animo: 'evil', nombre: 'Ponle peso', hace: 'Le complicas su próxima foto.' },
  { id: 'mordida', ataca: true, k: 'lapiz', animo: 'evil', nombre: 'Mordida', hace: 'Te quedas con las monedas de su próxima foto.' },
]
export const ficha = (id: Carta) => FICHAS.find((f) => f.id === id)!

/** Una carta. Con onClick es botón y enseña si está lista, usada o por salir. */
export function Kard({ c, listas = 1, vista = true, onClick }: { c: Ficha; listas?: number; vista?: boolean; onClick?: () => void }) {
  const usada = vista && !listas
  const clase = `kard ${c.k} ${c.deep ? 'deep' : ''} ${c.ataca ? 'atk' : ''} ${vista ? '' : 'no'} ${usada ? 'used' : ''}`
  const cont = <span><Bug k={c.k} animo={vista ? c.animo : 'sleep'} /><b>{vista ? c.nombre : 'Por salir'}</b><small>{vista ? c.hace : 'Sigue en algún paquete'}</small></span>
  if (!onClick) return <div className={clase}>{cont}</div>
  return <button type="button" className={clase} onClick={onClick}>{cont}{usada ? <i className="x u">Usada</i> : listas > 1 && <i className="x"><span className="vh">Tienes </span>×{listas}</i>}</button>
}
