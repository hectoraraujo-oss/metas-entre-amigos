import { useState } from 'react'
import { enLista, persona, plural, semanaDe, useJuego } from '../../juego'
import type { Carta, Estado, Persona } from '../../api/tipos'
import { Boton } from '../../ui/piezas'
import { Kard, ficha, type Ficha } from './Kard'

const PESOS = ['Cantando', 'Antes de las 8 am', 'Con 20 sentadillas', 'Con un desconocido']

/** Si se puede usar en este momento, y qué decirle. */
function momento(e: Estado, yo: Persona, c: Ficha): { puede: boolean; nota: string } {
  if (!e.cartas[c.id]) return { puede: false, nota: 'Ya no te queda ninguna. Te puede volver a salir.' }
  if (c.id === 'salvar') {
    const mios = e.rescates.filter((r) => r.de === e.yo)
    const r = mios.find((x) => ['votando', 'oferta', 'aceptado', 'solo_carta'].includes(x.estado))
    if (mios.filter((x) => ['votando', 'oferta', 'aceptado', 'solo_carta'].includes(x.estado)).length > 1) return { puede: false, nota: 'Tienes dos rachas en juego. Entra desde Hoy a la que quieras salvar y úsala ahí.' }
    if (r) return { puede: true, nota: r.racha > 0 ? `Tu racha de ${r.racha} está en juego. Con esta la salvas ya.` : 'Tu racha está en juego. Con esta la salvas ya.' }
    if (mios.some((x) => x.estado === 'prueba')) return { puede: false, nota: 'Ya mandaste la prueba de tu condición. Espera a que la validen.' }
    return { puede: false, nota: 'La puedes usar cuando se te caiga la racha.' }
  }
  if (c.id === 'pausar') {
    const m = yo.metas.find((x) => x.tipo === 'constancia'), s = m && semanaDe(m, e.lunes)
    if (!m || !s) return { puede: false, nota: 'Solo sirve con una meta de constancia.' }
    if (s.estado === 'cumplida') return { puede: false, nota: 'Ya cumpliste esta semana. Guárdala para otra.' }
    if (s.dias < 2) return { puede: false, nota: 'Tu semana ya es de un solo día. No se le puede quitar más.' }
    if (s.estado !== 'abierta' || e.rescates.some((r) => r.meta === m.id && r.lunes === e.lunes)) return { puede: false, nota: 'Esta semana ya no se puede pausar.' }
    return { puede: true, nota: `Tu semana pasa de ${s.dias} días a ${s.dias - 1}.` }
  }
  if (c.id === 'extra') return e.extra ? { puede: false, nota: 'Hoy ya tienes tiempo extra. Tu foto vale hasta mañana a las 12.' } : { puede: true, nota: 'Para los días que se te juntó todo.' }
  if (e.gente.length < 2) return { puede: false, nota: 'Falta a quién aplicársela. Invita a alguien a tu grupo.' }
  return { puede: true, nota: c.id === 'robo' ? 'Sale al azar de las suyas con giribilla. Las que salvan no se roban.' : c.id === 'peso' ? 'Si no lo hace, su foto cuenta, pero no gana monedas.' : 'Son 50 y ni las ve pasar.' }
}

export function Detalle({ id, objetivo, alCerrar }: { id: Carta; objetivo: string | null; alCerrar: () => void }) {
  const { e, yo, haz, toast } = useJuego()
  const c = ficha(id)
  const [quien, setQuien] = useState(objetivo)
  const [peso, setPeso] = useState('')
  const [falta, setFalta] = useState('')
  const [botin, setBotin] = useState<{ carta: Carta; de: string } | null>(null)

  if (botin) return <><Kard c={ficha(botin.carta)} /><p className="nota" role="status">Le robaste {ficha(botin.carta).nombre} a {botin.de}. Ya sabe que fuiste tú.</p></>

  const { puede, nota } = momento(e, yo, c)
  const otros = e.gente.filter((p) => p.id !== e.yo)
  const libre = (p: Persona) => !p.protegido && !p.golpeado
  const victima = otros.find((p) => p.id === quien && libre(p))
  const regresaron = otros.filter((p) => p.protegido).map((p) => p.nombre)
  const tocados = otros.filter((p) => p.golpeado && !p.protegido).map((p) => p.nombre)

  const defiende = async () => {
    const s = yo.metas.flatMap((m) => (m.tipo === 'constancia' ? [semanaDe(m, e.lunes)] : []))[0]
    const r = await haz('usar_carta', { carta_: id, a_quien: null, texto_: null })
    alCerrar()
    if (r.ok) toast(id === 'salvar' ? 'Listo. Tu racha sigue.' : id === 'extra' ? 'Tienes hasta mañana a las 12.' : `Listo. Esta semana ${s?.dias === 2 ? 'es' : 'son'} ${plural((s?.dias ?? 2) - 1, 'día', 'días')}.`)
  }
  const ataca = async () => {
    const texto = peso.trim()
    if (!victima) { setFalta('Primero escoge a tu víctima.'); return }
    if (id === 'peso' && (texto.length < 3 || texto.length > 60)) { setFalta('Falta cómo se la vas a complicar.'); return }
    const r = await haz('usar_carta', { carta_: id, a_quien: victima.id, texto_: id === 'peso' ? texto : null })
    if (r.ok && id === 'robo' && r.r) { setBotin({ carta: r.r, de: victima.nombre }); return }
    alCerrar() // el aviso de error sale detrás de la hoja, por eso también se cierra si falló
    if (r.ok) toast(id === 'peso' ? `La próxima foto de ${victima.nombre} va así: ${texto}.` : `La próxima foto de ${victima.nombre} te paga a ti.`)
  }

  return <>
    <Kard c={c} />
    <p className="nota">{nota}</p>
    {puede && c.ataca && <>
      <p className="lab" id="carta-quien">¿A quién?</p>
      <div className="chips" role="group" aria-labelledby="carta-quien">{otros.map((p) => <button key={p.id} type="button" disabled={!libre(p)} aria-pressed={victima?.id === p.id} onClick={() => { setQuien(p.id); setFalta('') }}>{p.nombre}</button>)}</div>
      {regresaron.length > 0 && <p className="kd">{enLista(regresaron)} {regresaron.length === 1 ? 'acaba' : 'acaban'} de regresar. Por unos días nadie {regresaron.length === 1 ? 'le' : 'les'} puede hacer nada.</p>}
      {tocados.length > 0 && <p className="kd">A {enLista(tocados)} ya {tocados.length === 1 ? 'le' : 'les'} tocó esta semana.</p>}
      {otros.some(libre) && <>
        {id === 'peso' && <>
          <p className="lab" id="carta-peso">¿Cómo va su foto?</p>
          <div className="chips" role="group" aria-labelledby="carta-peso">{PESOS.map((t) => <button key={t} type="button" aria-pressed={peso === t} onClick={() => { setPeso(t); setFalta('') }}>{t}</button>)}</div>
          <input className="inp" maxLength={60} value={peso} autoComplete="off" aria-label="O escribe la tuya" placeholder="O escribe la tuya" onChange={(x) => { setPeso(x.target.value); setFalta('') }} />
        </>}
        <p className="err" role="status">{falta}</p>
        <Boton accion={ataca}>Aplicársela</Boton>
      </>}
    </>}
    {puede && !c.ataca && <Boton accion={defiende}>Usar ahora</Boton>}
  </>
}

/** "Lalo te puso peso", con nombres y tiempos correctos. */
export function golpeTexto(e: Estado, g: Estado['golpes'][number]): { titulo: string; detalle: string } {
  const mio = g.de === e.yo, ami = g.para === e.yo
  const de = persona(e, g.de)?.nombre ?? 'Alguien', para = persona(e, g.para)?.nombre ?? 'alguien'
  if (g.carta === 'robo') {
    const botin = g.texto && ficha(g.texto as Carta)?.nombre
    return { titulo: mio ? `Le robaste una carta a ${para}.` : ami ? `${de} te robó una carta.` : `${de} le robó una carta a ${para}.`, detalle: botin ? `${mio ? 'Te llevaste' : 'Se llevó'} ${botin}.` : '' }
  }
  if (g.carta === 'peso') return {
    titulo: mio ? `Le pusiste peso a ${para}.` : ami ? `${de} te puso peso.` : `${de} le puso peso a ${para}.`,
    detalle: `${ami ? 'Tu' : 'Su'} ${g.activo ? 'próxima foto va' : 'foto iba'} así: ${g.texto ?? 'con algo más'}.`,
  }
  return {
    titulo: mio ? `Le metiste mordida a ${para}.` : ami ? `${de} te metió mordida.` : `${de} le metió mordida a ${para}.`,
    detalle: mio ? (g.activo ? 'Su próxima foto te paga a ti.' : 'Te quedaste con las monedas de su foto.') : `${g.activo ? 'Se lleva' : 'Se llevó'} las monedas de ${ami ? 'tu' : 'su'} ${g.activo ? 'próxima ' : ''}foto.`,
  }
}
