import { persona, useJuego } from '../../juego'
import type { Reto } from '../../api/tipos'
import { Boton, Bug, Fig, Imagen } from '../../ui/piezas'
import { cuando, queda } from './fechas'

/** Un reto mío, de frente: quien reta contra quien responde y las monedas en medio. */
export function Arena({ r, titulo, alSubir, alRajarse }: { r: Reto; /** El primero ya va en el h1 */ titulo?: string; alSubir: () => void; alRajarse: () => void }) {
  const { e, haz, toast } = useJuego()
  const de = persona(e, r.de), para = persona(e, r.para)
  if (!de || !para) return null
  const mio = r.para === e.yo, fecha = cuando(e.hoy, r.vence)
  const fotos = e.fotos.filter((f) => f.tipo === 'reto' && f.ref === r.id) // la más nueva primero
  const prueba = fotos.find((f) => f.estado === 'espera')
  const otra = r.estado === 'aceptado' ? fotos.find((f) => f.estado === 'otra') : undefined
  const revisor = otra && persona(e, otra.quien)
  const nadieMas = e.gente.length < 3

  return <article className="reto">
    {titulo && <h2 className="tit">{titulo}</h2>}
    <div className="arena">
      <i className={`fondo c${para.color}`} aria-hidden="true" /><i className={`fondo izq c${de.color}`} aria-hidden="true" />
      <div className="duel"><Fig p={de} animo="happy" /><p className="pot"><b>{r.monedas}</b><span>monedas</span></p><Fig p={para} animo={r.estado === 'lanzado' ? 'awake' : 'happy'} /></div>
      <div className="deal">
        {r.estado === 'prueba' && prueba && <div className="pic"><Imagen f={prueba} alt={mio ? 'Tu prueba' : `La prueba de ${para.nombre}`} /></div>}
        {mio && r.estado === 'aceptado' && <p className="tick"><Bug k="reloj" animo="happy" /><span>{queda(e.ahora, e.hoy, r.vence)} Yo llevo el tiempo.</span></p>}
        <h3>{r.texto}</h3>
        {r.estado === 'prueba' ? <p>{mio ? `Falta que la valide alguien que no sea ${de.nombre}.` : 'Son tus monedas, así que la valida alguien más.'} {nadieMas ? 'No hay nadie más en el grupo, así que en 24 horas cuenta sola.' : 'Si nadie contesta en 24 horas, cuenta.'}</p>
          : mio && r.estado === 'lanzado' ? <p>Tienes hasta <b>{fecha === 'hoy' ? 'hoy en la noche' : fecha}</b>. Las monedas las pone {de.nombre}.</p>
            : mio ? <p>{otra && <b>{revisor?.nombre ?? 'Quien la revisó'} dice que a tu foto le falta. Sube otra. </b>}{nadieMas ? `${de.nombre} no la puede validar, porque son sus monedas. En 24 horas cuenta sola.` : `La valida cualquiera menos ${de.nombre}, porque son sus monedas.`}</p>
              : r.estado === 'lanzado' ? <p>Falta que {para.nombre} conteste. Es para <b>{fecha}</b>. Si no le entra, tus monedas regresan.</p>
                : <p>Tiene hasta <b>{fecha === 'hoy' ? 'hoy en la noche' : fecha}</b> para mandar su prueba.</p>}
        {mio && r.estado === 'lanzado' && <Boton accion={async () => { if ((await haz('responder_reto', { reto_: r.id, acepta: true })).ok) toast('Le entraste. Ya corre el tiempo.') }}>Le entro</Boton>}
        {mio && r.estado === 'aceptado' && <button type="button" className="btn" onClick={alSubir}>Subir mi prueba</button>}
        {mio && r.estado !== 'prueba' && <button type="button" className="link" onClick={alRajarse}>Me rajo</button>}
      </div>
    </div>
  </article>
}
