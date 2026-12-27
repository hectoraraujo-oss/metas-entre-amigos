import { useState } from 'react'
import { fotosDe, metaPrincipal, semanaDe, useJuego } from '../../juego'
import type { Persona } from '../../api/tipos'
import { Av, Boton, Bug, Hoja } from '../../ui/piezas'

/** Cuántas lleva cada quien contra lo que se propuso. */
export function EstaSemana() {
  const { e } = useJuego()
  const racha = (p: Persona) => metaPrincipal(p)?.racha ?? 0
  const gente = [...e.gente].sort((a, b) => Number(b.id === e.yo) - Number(a.id === e.yo) || racha(b) - racha(a))
  return <section aria-labelledby="hoy-semana"><h2 id="hoy-semana">Esta semana</h2><ul>{gente.flatMap((p) => p.metas.map((m) => {
    const s = semanaDe(m, e.lunes)
    if (!s) return null
    const fotos = fotosDe(e, m.id, e.lunes), van = fotos.filter((f) => f.estado === 'vale').length, espera = fotos.length - van
    const nota = [s.chica, espera ? `${espera} en espera` : '', s.estado === 'cumplida' ? 'Cumplida' : s.estado === 'salvada' ? 'Racha salvada' : s.estado === 'perdida' ? 'Ya no salió' : ''].filter(Boolean).join('. ')
    return <li key={m.id} className={`r c${p.color}`}><Av p={p} />
      <div className="rt"><p className="rg"><b>{p.id === e.yo ? 'Tú' : p.nombre}</b> {m.titulo}</p>
        <div className="pips" aria-hidden="true">{Array.from({ length: s.dias }, (_, i) => <i key={i} className={i < van ? 'on' : i < van + espera ? 'medio' : ''} />)}</div>
        {nota && <p className="chica">{nota}</p>}</div>
      <p className="cnt"><b>{van}</b> de {s.dias}</p>
    </li>
  }))}</ul></section>
}

const FRASES = ['Sube lo que traigas, aunque esté feo.', 'Un avance chico cuenta. Aquí lo validamos.', 'Te marco mañana y la destrabamos.']

/** Quien lleva una semana sin subir nada. */
export function Empujon() {
  const { e, haz, toast } = useJuego()
  const [para, setPara] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [mandados, setMandados] = useState<Record<string, string>>({})
  const p = e.gente.find((g) => g.id === para)
  const cierra = () => { setPara(null); setTexto('') }
  const manda = async () => {
    if (!p) return
    const t = texto.trim()
    const { ok } = await haz('mandar_recado', { a_quien: p.id, texto_: t })
    if (ok) { setMandados((m) => ({ ...m, [p.id]: t })); toast('Mensaje enviado.'); cierra() }
  }
  return <>
    {e.gente.filter((g) => g.id !== e.yo && g.sin_subir >= 7).map((g) => {
      const dicho = mandados[g.id]
      return <section key={g.id} className="wake" aria-label={`${g.nombre} necesita un empujón`}>
        <div><Bug k="lapiz" animo={dicho ? 'happy' : 'awake'} /><div><Av p={g} /><h2>{dicho ? 'Mensaje enviado' : `${g.nombre} necesita un empujón`}</h2>
          <p>{dicho ? `Le escribiste: ${dicho}` : `Lleva ${g.sin_subir} días sin subir foto${metaPrincipal(g) ? ` de ${metaPrincipal(g).titulo}` : ''}. Un mensaje tuyo ayuda.`}</p></div></div>
        {!dicho && <button type="button" className="btn pink" onClick={() => setPara(g.id)}>Mandarle un mensaje</button>}
      </section>
    })}
    <Hoja abierta={!!p} alCerrar={cierra} titulo={p && `Un mensaje para ${p.nombre}`}>
      {FRASES.map((f) => <button key={f} type="button" className="say" onClick={() => setTexto(f)}>{f}</button>)}
      <label htmlFor="hoy-recado">O con tus palabras</label>
      <textarea id="hoy-recado" maxLength={200} value={texto} onChange={(x) => setTexto(x.target.value)} />
      <Boton accion={manda} disabled={!texto.trim()} espera="Mandando…">Mandar</Boton>
    </Hoja>
  </>
}
