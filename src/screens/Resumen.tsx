// Así se vio la semana: fotos, quién cumplió, cómo le fue a cada quien y el domingo.
import { useState } from 'react'
import './Resumen.css'
import { DIAS, comoLlamar, enLista, faltaHoy, fotosDe, nombreDia, numDia, persona, plural, semanaDe, suma, useJuego } from '../juego'
import type { Estado, Foto, Meta, Persona, Semana } from '../api/tipos'
import { Av, BICHOS, Bug, Hoja, Imagen, SubirFoto } from '../ui/piezas'
import { ir } from '../ruta'
import { Mosaico } from './resumen/Mosaico'
import { Lunes } from './resumen/Lunes'

const numSemana = (e: Estado, lunes: string) => Math.round((Date.parse(lunes) - Date.parse(e.grupo.inicio)) / 604_800_000) % 4 + 1
const mes = (dia: string) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-MX', { month: 'long', timeZone: 'UTC' })
const rango = (lunes: string) => {
  const fin = suma(lunes, 6), a = mes(lunes), b = mes(fin)
  return `Del ${Number(lunes.slice(8))}${a === b ? '' : ` de ${a}`} al ${Number(fin.slice(8))} de ${b}`
}
/** Los nombres con "tú" al final */
const nombres = (e: Estado, ids: string[]) => enLista([...ids.filter((x) => x !== e.yo).map((x) => comoLlamar(e, x)), ...(ids.includes(e.yo) ? ['tú'] : [])])

function dicho(e: Estado, p: Persona, m: Meta, s: Semana, subidas: number): string {
  const mia = p.id === e.yo, actual = s.lunes === e.lunes
  const r = e.rescates.find((x) => x.meta === m.id && x.lunes === s.lunes)
  const chica = s.chica ? `: ${s.chica}` : ''
  if (s.estado === 'cumplida') {
    const base = m.tipo === 'largo' ? `${mia ? 'Cumpliste' : 'Cumplió'}${chica}.` : mia ? 'Cumpliste tu plan.' : 'Cumplió su plan.'
    return actual && m.racha > 1 ? `${base} ${mia ? 'Llevas' : 'Lleva'} ${m.racha} seguidas.` : base
  }
  if (s.estado === 'salvada') {
    const quien = mia ? 'Salvaste tu racha' : 'Salvó su racha', de = r?.racha ? ` de ${r.racha}` : ''
    if (!r) return quien + '.'
    const cumplio = e.fotos.some((f) => f.tipo === 'rescate' && f.ref === r.id && f.estado === 'vale')
    return `${quien}${de} ${cumplio && r.condicion ? `con la condición del grupo: ${r.condicion}.` : 'con una carta.'}`
  }
  if (s.estado === 'perdida') {
    const cayo = r?.racha ? (mia ? `Se te fue tu racha de ${r.racha}. ` : `Se le fue su racha de ${r.racha}. `) : 'Esta no salió. '
    return `${cayo}${mia ? 'Vas' : 'Va'} de nuevo${m.mejor > 0 ? `. ${mia ? 'Tu' : 'Su'} mejor marca es ${m.mejor}` : ''}.`
  }
  if (r?.estado === 'prueba') return mia ? 'Tu condición está en espera de que la validen.' : 'Su condición está en espera de que la validen.'
  if (r && r.estado !== 'salvado' && r.estado !== 'perdido') return mia ? 'Tu racha está en juego.' : 'Su racha está en juego.'
  if (subidas >= s.dias) return 'Ya está completa. Falta que la validen.'
  if (!actual) return 'Todavía se está cerrando.'
  if (m.tipo === 'largo') return mia ? `Te falta${chica || ' tu avance'}.` : `Le falta${chica || ' su avance'}.`
  if (!subidas) return mia ? 'Todavía no subes la primera.' : 'Todavía no sube la primera.'
  return `${mia ? 'Te' : 'Le'} ${s.dias - subidas === 1 ? 'falta una' : `faltan ${s.dias - subidas}`}.`
}

export function Resumen() {
  const { e, yo, manda, toast } = useJuego()
  const [escogida, setEscogida] = useState<string | null>(null) // null: la actual, aunque cambie de semana con la app abierta
  const [viendo, setViendo] = useState<string | null>(null)
  const [sube, setSube] = useState(false)

  const semanas: string[] = []
  for (let l = e.lunes; l >= e.grupo.inicio && l >= suma(e.lunes, -56); l = suma(l, -7)) semanas.unshift(l)
  if (!semanas.length) semanas.push(e.lunes)
  const lu = escogida && semanas.includes(escogida) ? escogida : e.lunes
  const i = semanas.indexOf(lu), fin = suma(lu, 6), actual = lu === e.lunes, domingo = numDia(e.hoy) === 6
  const va = (n: number) => { const l = semanas[i + n]; if (l) setEscogida(l === e.lunes ? null : l) }
  const solo = e.gente.length === 1

  const deSemana = (f: Foto) => f.dia >= lu && f.dia <= fin
  const contadas = e.fotos.filter((f) => f.tipo === 'meta' && f.estado !== 'otra' && deSemana(f))
  const hay = contadas.filter((f) => f.archivo)
  // La grande es la más nueva que ya tenga estampa.
  const portada = hay.find((f) => f.estampa) ?? hay[0]
  const mosaico = portada ? [portada, ...hay.filter((f) => f !== portada)] : []

  const porDia = DIAS.map((_, d) => contadas.filter((f) => numDia(f.dia) === d).length)
  const top = Math.max(...porDia)
  const mejor = top > 1 && porDia.filter(Boolean).length > 1 && porDia.filter((n) => n === top).length === 1 ? porDia.indexOf(top) : -1

  const ganaron = (motivo: 'plan' | 'regreso') => [...new Set(e.paquetes_grupo.filter((p) => p.motivo === motivo && p.lunes === lu).map((p) => p.de))].filter((id) => persona(e, id))
  const plan = ganaron('plan'), regreso = ganaron('regreso')
  const cerrados = e.paquetes.filter((p) => !p.abierto && p.lunes === lu)
  const tengo = (motivo: string) => cerrados.some((p) => p.motivo === motivo)
  const abrir = <button type="button" className="btn" onClick={() => ir('cartas')}>Abrir mi paquete</button>

  const filas = e.gente.flatMap((p) => p.metas.flatMap((m) => { const s = semanaDe(m, lu); return s ? [{ p, m, s, fotos: fotosDe(e, m.id, lu) }] : [] }))

  const relax = e.fotos.filter((f) => f.tipo === 'relax' && deSemana(f))
  const relaxVe = relax.filter((f) => f.archivo)
  const puedoRelax = actual && domingo && !relax.some((f) => f.de === e.yo && f.dia === e.hoy)

  const f = e.fotos.find((x) => x.id === viendo)
  const cierreAbierto = !!e.cierre && !e.cierre.gano && !e.cierre.mi_voto && !solo
  const ligaCierre = e.cierre && actual && <a className={`btn ${cierreAbierto ? '' : 'quiet'} cie`} href="#cierre">{cierreAbierto ? 'Cerró el mes. Ver y votar' : 'Ver el cierre del mes'}</a>

  return <main className="app s-resumen">
    <div className="wk">
      <button type="button" aria-label="Semana anterior" disabled={i === 0} onClick={() => va(-1)}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3L5 10l7 7" /></svg></button>
      <p aria-live="polite">Semana {numSemana(e, lu)} de 4<span>{rango(lu)}</span></p>
      <button type="button" aria-label="Semana siguiente" disabled={actual} onClick={() => va(1)}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3l7 7-7 7" /></svg></button>
    </div>
    <h1>{contadas.length ? `${solo ? 'Subiste' : 'Subieron'} ${plural(contadas.length, 'foto', 'fotos')}` : actual ? 'Aquí van las fotos' : 'Semana en blanco'}</h1>
    <p className="sub">{contadas.length ? (actual && !domingo ? 'Así va la semana.' : `Así se vio ${solo ? 'tu' : 'su'} semana.`) : actual ? 'Todavía no hay ninguna.' : 'De esta no quedó evidencia.'}</p>
    {cierreAbierto && ligaCierre}

    {mosaico.length > 0 ? <Mosaico key={lu} fotos={mosaico} alVer={setViendo} /> : <div className="vacio">
      <div className="fila" aria-hidden="true">{BICHOS.map((k) => <Bug key={k} k={k} animo={actual && !contadas.length ? 'awake' : 'sleep'} />)}</div>
      <p>{contadas.length ? 'Las fotos de esta semana ya se borraron. Los días sí cuentan.' : actual ? 'La primera que suba se lleva el lugar grande.' : 'Nadie subió nada. Pasa hasta en los mejores grupos.'}</p>
      {actual && !contadas.length && yo.metas.some((m) => faltaHoy(e, m)) && <a className="btn" href="#hoy">Subir la mía</a>}
    </div>}

    {plan.length > 0 && <section className="win-b">
      <div className="pair">{plan.slice(0, 5).map((id) => <Av key={id} p={persona(e, id)!} />)}</div>
      <h2>{plan.length > 4 ? `${plan.length} personas cumplieron todo su plan` : plan.length > 1 ? `${nombres(e, plan)} cumplieron todo su plan` : plan[0] === e.yo ? 'Cumpliste todo tu plan' : `${nombres(e, plan)} cumplió todo su plan`}</h2>
      <p>{plan.length > 4 && `${nombres(e, plan)}. `}{plan.length > 1 ? 'Hay un paquete para cada quien.' : plan[0] === e.yo ? 'Te ganaste un paquete.' : 'Se lleva un paquete.'}</p>
      {tengo('plan') && abrir}
    </section>}

    {filas.length > 0 && <section>
      <h2>{solo ? 'Cómo te fue' : 'Cómo le fue a cada quien'}</h2>
      <div className="dl" aria-hidden="true">{['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map((d) => <span key={d}>{d}</span>)}</div>
      <ul>{filas.map(({ p, m, s, fotos }) => <li key={m.id} className={`res c${p.color}`}>
        <Av p={p} />
        <p className="nm">{comoLlamar(e, p.id)} <span>{m.titulo}</span></p>
        <p className="cnt"><b>{fotos.length}</b> de {s.dias}</p>
        <div className="dd" aria-hidden="true">{DIAS.map((d, n) => <i key={d} className={fotos.some((x) => numDia(x.dia) === n) ? 'on' : ''} />)}</div>
        <p className="say-r">{dicho(e, p, m, s, fotos.length)}</p>
      </li>)}</ul>
      {mejor >= 0 && <p className="fact">{solo ? 'Tu' : 'Su'} mejor día {actual && !domingo ? 'va siendo' : 'fue'} el {DIAS[mejor]}, con {top} fotos.</p>}
    </section>}

    {regreso.length > 0 && <section className="back-b">
      <Bug k="lapiz" animo="happy" />
      <div><h2>{regreso.length === 1 ? (regreso[0] === e.yo ? '¡Volviste!' : `¡Volvió ${comoLlamar(e, regreso[0])}!`) : `¡Volvieron ${nombres(e, regreso)}!`}</h2>
        <p>{regreso.length > 1 ? 'Llevaban más de una semana sin subir nada. Hay paquete por regresar.' : regreso[0] === e.yo ? 'Llevabas más de una semana sin subir nada. Te llevas un paquete por regresar.' : 'Llevaba más de una semana sin subir nada. Se lleva un paquete por regresar.'}</p></div>
      {tengo('regreso') && abrir}
    </section>}

    {tengo('compra') && !tengo('plan') && !tengo('regreso') && <section>{abrir}</section>}

    {(puedoRelax || relaxVe.length > 0) && <section className="relax">
      <div className="row" aria-hidden="true">{BICHOS.map((k) => <Bug key={k} k={k} animo="sleep" />)}</div>
      <h2>{actual && domingo ? 'Ya estuvo. Descansa.' : solo ? 'Así descansaste' : 'Así descansaron'}</h2>
      {puedoRelax && <p>Manda foto de cómo te relajas antes de empezar la semana. Nadie la valida y no cuenta para nada.</p>}
      <div className="rg4">
        {relaxVe.map((x) => { const p = persona(e, x.de); return <button key={x.id} type="button" className="fr" onClick={() => setViendo(x.id)} aria-label={`Foto de relax de ${comoLlamar(e, x.de)}`}><Imagen f={x} alt="" estampa={false} />{p && <Av p={p} />}</button> })}
        {puedoRelax && <button className="me" type="button" onClick={() => setSube(true)}>Subir la mía</button>}
      </div>
    </section>}

    {actual && domingo && <Lunes semana={numSemana(e, suma(e.lunes, 7))} />}
    {!cierreAbierto && ligaCierre}

    <Hoja abierta={!!f} alCerrar={() => setViendo(null)} titulo={f && `${comoLlamar(e, f.de)}, ${nombreDia(f.dia)}`}>
      {f && <><div className="shot"><Imagen f={f} alt={`Foto de ${comoLlamar(e, f.de)}`} /></div><p className="gris">{pie(e, f)}</p></>}
    </Hoja>
    <SubirFoto abierta={sube} alCerrar={() => setSube(false)} titulo="¿Cómo te relajas hoy?" alMandar={async (b) => { const ok = await manda('relax', null, b); if (ok) toast('Qué rico. Nos vemos el lunes.'); return ok }} />
  </main>
}

function pie(e: Estado, f: Foto): string {
  if (f.tipo === 'relax') return 'Foto de relax. No cuenta para nada y así está bien.'
  const m = persona(e, f.de)?.metas.find((x) => x.id === f.meta)
  const peso = f.peso ? ` Le tocaba así: ${f.peso}.${f.peso_ok === false ? ' No se armó, así que fue sin monedas.' : ''}` : ''
  const validada = f.estado === 'espera' ? (f.de === e.yo ? 'En espera de que alguien la valide.' : 'En espera de validación.')
    : f.quien ? (f.quien === e.yo ? 'La validaste tú.' : `La validó ${comoLlamar(e, f.quien)}.`)
      : f.estampa ? 'La validó alguien que ya no está.' : 'Nadie la revisó en 24 horas, así que cuenta.'
  return `${m ? m.titulo + '. ' : ''}${validada}${peso}`
}
