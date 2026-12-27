import { useEffect, useRef, useState } from 'react'
import { useJuego } from '../../juego'
import type { Carta } from '../../api/tipos'
import { Bug } from '../../ui/piezas'
import { Kard, ficha } from './Kard'

/** Un paquete a pantalla completa: se toca, se rompe y sale la carta. */
export function Paquete({ id, quedan, alCerrar, alSiguiente }: { id: string; quedan: number; /** abrio: sí salió carta */ alCerrar: (abrio: boolean) => void; alSiguiente: () => void }) {
  const { haz, toast } = useJuego()
  const ref = useRef<HTMLDialogElement>(null)
  const vivo = useRef(true)
  const [roto, setRoto] = useState(false)
  const [carta, setCarta] = useState<Carta | null>(null)
  useEffect(() => { vivo.current = true; const d = ref.current!; if (!d.open) d.showModal(); return () => { vivo.current = false } }, [])
  const abre = async () => {
    if (roto) return
    setRoto(true)
    const [r] = await Promise.all([haz('abrir_paquete', { paquete_: id }), new Promise((ok) => setTimeout(ok, 750))])
    // Si cerró a media animación, la carta de todos modos es suya.
    if (!vivo.current) { if (r.ok) toast(`Te salió ${ficha(r.r).nombre}.`); return }
    if (r.ok) setCarta(r.r); else ref.current?.close()
  }
  return <dialog ref={ref} className="pack" aria-label="Paquete" onClose={() => { alCerrar(!!carta); if (carta) toast(`${ficha(carta).nombre} ya está en tu colección.`) }}><div className="in">
    <h2 role="status">{carta ? '¡Te salió!' : 'Tócalo para abrirlo'}</h2>
    {carta ? <Kard c={ficha(carta)} /> : <button type="button" className={`foil ${roto ? 'torn' : ''}`} aria-label="Abrir el paquete" onClick={abre}><i className="bt"><Bug k="libro" animo="happy" /></i><i className="tp" /></button>}
    {carta && <button type="button" className="btn" autoFocus onClick={() => (quedan ? alSiguiente() : ref.current!.close())}>{quedan ? 'Abrir el siguiente' : 'Guardar mi carta'}</button>}
    {carta ? quedan > 0 && <button type="button" className="link" onClick={() => ref.current!.close()}>Luego abro {quedan === 1 ? 'el otro' : 'los demás'}</button>
      : !roto && <button type="button" className="link" onClick={() => ref.current!.close()}>Ahorita no</button>}
  </div></dialog>
}
