import { useId, useState } from 'react'
import { plural, semanaDe, useJuego } from '../../juego'
import type { Meta } from '../../api/tipos'
import { Boton, Hoja } from '../../ui/piezas'
import { limites } from './cuentas'

/** Confirmar o ajustar la semana que empieza. */
export function PonSemana({ m, alCerrar }: { m: Meta; alCerrar: () => void }) {
  const { e, haz, toast } = useJuego()
  const id = useId()
  const s = semanaDe(m, e.lunes)
  const [dias, setDias] = useState(s?.dias ?? 1)
  const [chica, setChica] = useState(s?.chica ?? '')
  const largo = m.tipo === 'largo'
  const { min, max } = s ? limites(e, m, s) : { min: 1, max: 7 }
  const guarda = async () => {
    const { ok } = await haz('poner_semana', { meta_: m.id, lunes_: e.lunes, dias_: largo ? null : dias, chica_: largo ? chica.trim() : null })
    if (ok) { toast('Listo. Esa es tu semana.'); alCerrar() }
  }
  return <Hoja abierta alCerrar={alCerrar} titulo={largo ? '¿Qué avanzas esta semana?' : '¿Cuántos días esta semana?'} cerrar="Luego">
    <p className="nota">{m.titulo}{largo && m.mes ? `. Este mes: ${m.mes}` : ''}</p>
    {largo
      ? <><label htmlFor={id}>Un avance chico que quepa en una foto</label><input id={id} className="inp" value={chica} maxLength={70} onChange={(x) => setChica(x.target.value)} /></>
      : <>
        <div className="paso" role="group" aria-label="Días de esta semana">
          <button type="button" aria-label="Un día menos" disabled={dias <= min} onClick={() => setDias(dias - 1)}>−</button>
          <p aria-live="polite"><b>{dias}</b>{dias === 1 ? 'día' : 'días'}</p>
          <button type="button" aria-label="Un día más" disabled={dias >= max} onClick={() => setDias(dias + 1)}>+</button>
        </div>
        <p className="nota">{e.hoy === e.lunes ? 'Hoy le puedes subir o bajar. Desde mañana solo se puede subir.' : `Ya empezó la semana, así que solo le puedes subir. Lo más que alcanza es ${plural(max, 'día', 'días')}.`}</p>
      </>}
    <Boton accion={guarda} disabled={largo && !chica.trim()} espera="Guardando…">{largo ? 'Esa es mi semana' : `Van ${plural(dias, 'día', 'días')}`}</Boton>
  </Hoja>
}
