import { useRef, useState, type FormEvent } from 'react'
import type { DatosMeta, Meta, Tipo } from '../../api/tipos'
import { DIAS, numDia, useJuego } from '../../juego'
import { VACIO, datosConstancia, datosLargo, diasDe, sugiere, tituloDe, type MetaConstancia, type MetaLargo } from '../acceso/borrador'
import { Caja, Dial, Dias, Opcion, Prueba } from '../acceso/campos'
import { COPIA, ETAPAS, diceDias, primeraSemana, pruebasDe } from '../acceso/textos'

/** Cambiar una meta que ya existe, o agregar la del tipo que falta (sin meta). */
export function FormaMeta({ tipo, meta, alGuardar }: { tipo: Tipo; meta?: Meta; alGuardar: () => void }) {
  const { e, haz, toast } = useJuego()
  const d = tipo === 'constancia'
  const [c, setC] = useState<MetaConstancia>(() => (meta ? { ...VACIO.constancia, pick: 'otra', propia: meta.titulo, confianza: meta.confianza, prueba: meta.prueba } : { ...VACIO.constancia, pick: 'otra' }))
  const [l, setL] = useState<MetaLargo>(() => (meta ? { ...VACIO.largo, titulo: meta.titulo, mes: meta.mes ?? '', confianza: meta.confianza, prueba: meta.prueba } : VACIO.largo))
  const [mal, setMal] = useState<{ campo: string; texto: string } | null>(null)
  const [va, setVa] = useState(false)
  const forma = useRef<HTMLFormElement>(null)
  const x = d ? c : l
  const ponC = (y: Partial<MetaConstancia>) => { setMal(null); setC((v) => ({ ...v, ...y })) }
  const ponL = (y: Partial<MetaLargo>) => { setMal(null); setL((v) => ({ ...v, ...y })) }
  const pon = (y: { confianza?: number; prueba?: string }) => (d ? ponC(y) : ponL(y))
  const titulo = d ? tituloDe(c) : l.titulo

  const manda = async (ev: FormEvent) => {
    ev.preventDefault()
    if (va) return
    const falta = !titulo.trim() ? { campo: 'titulo', texto: 'Escribe tu meta.' }
      : !d && !l.mes.trim() ? { campo: 'mes', texto: 'Falta hasta dónde llegas este mes.' }
        : !d && !meta && !l.etapa ? { campo: 'etapa', texto: 'Elige dónde vas hoy.' }
          : !x.prueba.trim() ? { campo: 'prueba', texto: 'Dinos qué foto vas a subir.' }
            : !d && !meta && !l.chica.trim() ? { campo: 'chica', texto: 'Pon un avance chico.' } : null
    setMal(falta)
    if (falta) { requestAnimationFrame(() => forma.current?.querySelector<HTMLElement>('[aria-invalid=true], [data-mal=true] button')?.focus()); return }
    // Al cambiar una meta, la base solo toma título, mes, confianza y prueba.
    const datos: DatosMeta = d ? datosConstancia(c) : datosLargo(l)
    setVa(true)
    const r = await haz('guardar_meta', { datos })
    setVa(false)
    if (!r.ok) return setMal({ campo: '', texto: 'No se guardó. Revisa tu conexión e inténtalo otra vez.' })
    toast(meta ? 'Meta cambiada' : 'Meta agregada')
    alGuardar()
  }
  const n = diasDe(c), corta = primeraSemana(n, DIAS.length - numDia(e.hoy))
  return <form ref={forma} noValidate onSubmit={manda} className={`forma ${d ? '' : 'long'}`}>
    <Caja id="j-titulo" etiqueta={d ? COPIA.constancia.campo : COPIA.largo.campo} ejemplo={COPIA[tipo].ejemplo} valor={d ? c.propia : l.titulo} alCambiar={(t) => (d ? ponC({ propia: t }) : ponL({ titulo: t }))} mal={mal?.campo === 'titulo'} error="j-err" />
    {!d && <Caja id="j-mes" etiqueta="¿Hasta dónde llegas este mes?" ejemplo="Tocar una canción completa" valor={l.mes} alCambiar={(mes) => ponL({ mes })} mal={mal?.campo === 'mes'} error="j-err" />}
    {!meta && <div className="campo"><p className="l">{d ? '¿Cuántos días lo haces hoy?' : '¿Dónde vas hoy?'}</p>
      {d ? <Dial valor={c.hoy} min={0} max={7} unidad={c.hoy === 1 ? 'día a la semana' : 'días a la semana'} etiqueta="Días a la semana que lo haces hoy" puntas={['0', '7']} alCambiar={(hoy) => ponC({ hoy })} />
        : <div className="opts slim" data-mal={mal?.campo === 'etapa'}>{ETAPAS.map(([k, t]) => <Opcion key={k} titulo={t} palomita={false} marcada={l.etapa === k} alTocar={() => ponL({ etapa: k })} />)}</div>}</div>}
    <div className="campo"><p className="l">¿Cuánta confianza tienes de lograrla?</p><Dial valor={x.confianza} min={1} max={10} unidad="de 10" etiqueta="Confianza del 1 al 10" puntas={['Poca', 'Toda']} alCambiar={(confianza) => pon({ confianza })} /></div>
    <Prueba id="j-prueba" tipo={tipo} valor={x.prueba} opciones={pruebasDe(tipo, titulo)} alCambiar={(prueba) => pon({ prueba })} mal={mal?.campo === 'prueba'} error="j-err" />
    {!meta && (d ? <div className="campo"><p className="l">Tu meta de cada semana</p><Dias dias={n} alCambiar={(dias) => ponC({ dias })} /><p className="chico">{diceDias(n, c.hoy, sugiere(c.hoy, c.confianza))} {corta}</p></div>
      : <Caja id="j-chica" etiqueta="El avance que cierras antes del domingo" ejemplo="Algo que quepa en una foto" valor={l.chica} alCambiar={(chica) => ponL({ chica })} mal={mal?.campo === 'chica'} error="j-err" />)}
    <p className="err" id="j-err" role="status">{mal?.texto}</p>
    <button type="submit" className="btn" disabled={va}>{va ? 'Guardando…' : meta ? 'Guardar cambios' : 'Agregar esta meta'}</button>
  </form>
}
