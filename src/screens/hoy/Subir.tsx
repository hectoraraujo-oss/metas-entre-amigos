import { useState } from 'react'
import { faltaHoy, semanaDe, useJuego } from '../../juego'
import type { Meta } from '../../api/tipos'
import { Bug, SubirFoto } from '../../ui/piezas'
import { cumplida, deCual, laRegresada, nombreDe, plazo } from './cuentas'

/** Un botón por cada meta que todavía pide foto, con lo que hay que saber antes de subirla. */
export function Subir() {
  const { e, yo, manda, toast } = useJuego()
  const [cual, setCual] = useState<string | null>(null)
  const golpe = (c: 'peso' | 'mordida') => e.golpes.filter((g) => g.para === e.yo && g.carta === c && g.activo).sort((a, b) => a.creado.localeCompare(b.creado))[0]
  const peso = golpe('peso'), mordida = golpe('mordida')
  const faltan = yo.metas.filter((m) => faltaHoy(e, m) || m.abierto).sort((a, b) => Number(cumplida(e, a)) - Number(cumplida(e, b)))
  const meta = yo.metas.find((m) => m.id === cual)
  if (!faltan.length && !meta) return e.extra ? <p className="tip">Usaste Tiempo extra. Tu día sigue abierto hasta mañana a las 12.</p> : null

  const texto = (m: Meta) => (m.abierto ? `Subir la ${de(m.abierto.dia)}` : m.tipo === 'largo' ? 'Subir mi avance de la semana' : cumplida(e, m) ? 'Subir otra, también suma' : 'Subir mi foto de hoy')
  const de = (dia: string) => deCual(e, dia).replace(/^el /, 'del ').replace(/^ayer$/, 'de ayer')
  const carga = peso && <div className="peso"><Bug k="pesa" animo="evil" /><p><b>{nombreDe(e, peso.de)} te puso peso: {peso.texto}</b><br />Si no lo haces, tu foto cuenta pero no da monedas.</p></div>
  const muerde = mordida && <p className="nota">{nombreDe(e, mordida.de)} te puso Mordida. Se queda con las monedas de tu próxima foto.</p>
  return <div className="subir">
    {carga}{muerde}
    {faltan.map((m, i) => {
      const f = laRegresada(e, m), a = m.abierto
      return <div key={m.id}>
        {f ? <p className="otra"><b>{nombreDe(e, f.quien)} te pidió otra foto{a ? ` ${de(a.dia)}` : ''}.</b> {a ? `Tienes hasta ${plazo(e, a.hasta)} para que cuente.` : 'Sube una donde se note mejor.'}</p>
          : a && <p className="otra"><b>La {de(a.dia)} sigue abierta.</b> Tienes hasta {plazo(e, a.hasta)}. Después subes la de hoy.</p>}
        <button type="button" className={`btn ${i || cumplida(e, m) ? 'quiet' : ''}`} onClick={() => setCual(m.id)}><span>{texto(m)}<small>{m.titulo}</small></span></button>
      </div>
    })}
    {e.extra && <p className="nota">Usaste Tiempo extra. La de hoy vale hasta mañana a las 12 del día.</p>}
    <SubirFoto abierta={!!meta} alCerrar={() => setCual(null)} titulo="¿Con qué lo pruebas?"
      nota={meta && <>
        <p className="nota"><b>{meta.titulo}.</b> {meta.tipo === 'largo' && semanaDe(meta, e.lunes)?.chica ? `Esta semana: ${semanaDe(meta, e.lunes)!.chica}. ` : ''}Quedaste en probarlo con: {meta.prueba}.</p>
        {meta.abierto && <p className="nota">Esta cuenta como la {de(meta.abierto.dia)}.</p>}
        {carga}{muerde}
      </>}
      alMandar={async (foto) => {
        const ok = !!meta && await manda('meta', meta.id, foto)
        if (ok) { toast(e.gente.length > 1 ? 'Subida. Falta que alguien la valide.' : 'Subida. Cuenta sola en 24 horas.'); scrollTo(0, 0) }
        return ok
      }} />
  </div>
}
