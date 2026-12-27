import { useState } from 'react'
import { fotosDe, plural, semanaDe, suma, useJuego } from '../../juego'
import type { Meta } from '../../api/tipos'
import { Boton, Hoja } from '../../ui/piezas'

const tope = (n: number) => Math.min(7, Math.max(1, n))

/** El domingo se deja puesta la meta de la semana que empieza mañana. */
export function Lunes({ semana }: { semana: number }) {
  const { e, yo } = useJuego()
  const [abierta, setAbierta] = useState<string | null>(null)
  const proxima = suma(e.lunes, 7)
  const meta = yo.metas.find((m) => m.id === abierta)
  const faltan = yo.metas.filter((m) => !semanaDe(m, proxima)?.puesta).length
  return <section>
    <h2>{faltan ? 'Mañana empieza otra' : 'Tu lunes ya está puesto'}</h2>
    <ul className="lun">{yo.metas.map((m) => {
      const s = semanaDe(m, proxima)
      return <li key={m.id}>{s?.puesta
        ? <div className="puesta"><p><span>{m.titulo}, semana {semana}</span><b>{m.tipo === 'largo' ? s.chica : plural(s.dias, 'día', 'días')}</b></p><button type="button" className="link" aria-label={`Cambiar ${m.titulo}`} onClick={() => setAbierta(m.id)}>Cambiar</button></div>
        : <button type="button" className="btn" onClick={() => setAbierta(m.id)}>{yo.metas.length > 1 ? `Poner mi lunes: ${m.titulo}` : 'Poner mi meta del lunes'}</button>}</li>
    })}</ul>
    <Hoja abierta={!!meta} alCerrar={() => setAbierta(null)} titulo={meta && `${meta.titulo}, semana ${semana}`} cerrar="Lo hago mañana">
      {meta && <Forma m={meta} lunes={proxima} alCerrar={() => setAbierta(null)} />}
    </Hoja>
  </section>
}

function Forma({ m, lunes, alCerrar }: { m: Meta; lunes: string; alCerrar: () => void }) {
  const { e, haz, toast } = useJuego()
  const s = semanaDe(m, lunes), esta = semanaDe(m, e.lunes)
  const hechas = fotosDe(e, m.id, e.lunes).length
  const [dias, setDias] = useState(() => tope(s?.puesta ? s.dias : hechas || s?.dias || esta?.dias || 3))
  const [chica, setChica] = useState(s?.chica ?? '')
  const [mal, setMal] = useState('')
  const largo = m.tipo === 'largo'
  const guarda = async () => {
    const texto = chica.trim()
    if (largo && !texto) { setMal('Pon un avance chico.'); return }
    const r = await haz('poner_semana', { meta_: m.id, lunes_: lunes, dias_: largo ? null : dias, chica_: largo ? texto : null })
    alCerrar()
    if (r.ok) toast(largo ? 'Listo. Ya sabes con qué arrancas el lunes.' : `Listo. El lunes arrancas con ${plural(dias, 'día', 'días')}.`)
  }
  if (largo) return <form className="stack" onSubmit={(x) => { x.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
    {esta?.chica && <p className="gris">Esta semana era: {esta.chica}.{hechas > 0 ? ' Subiste avance.' : ' Si no salió, repítela o hazla más chica.'}</p>}
    <label className="lab" htmlFor="lunes-chica">¿Qué avance chico haces?</label>
    <input id="lunes-chica" className="inp" maxLength={70} value={chica} autoComplete="off" placeholder="Algo que quepa en una semana" onChange={(x) => { setChica(x.target.value); setMal('') }} />
    <p className="err" role="status">{mal}</p>
    <Boton accion={guarda}>Esa es mi semana</Boton>
  </form>
  const dicho = dias === 7 ? 'Con 7 no puedes fallar ni una vez.' : !hechas ? 'Esta semana no salió. Ponte una que sí te quepa.' : dias === hechas ? `Esta semana hiciste ${hechas}. ¿Repetimos?` : dias < hechas ? 'Bajarle también se vale.' : `${dias - hechas === 1 ? 'Uno' : dias - hechas} más que esta semana. Va.`
  return <>
    <p aria-live="polite">{dicho}</p>
    <div className="days">
      <button type="button" aria-label="Un día menos" disabled={dias === 1} onClick={() => setDias(tope(dias - 1))}>−</button>
      <output aria-live="polite"><b>{dias}</b><span>{dias === 1 ? 'día' : 'días'}</span></output>
      <button type="button" aria-label="Un día más" disabled={dias === 7} onClick={() => setDias(tope(dias + 1))}>+</button>
    </div>
    <Boton accion={guarda}>Esa es mi semana</Boton>
  </>
}
