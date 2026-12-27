import { useState } from 'react'
import type { Meta, Tipo } from '../api/tipos'
import { useJuego } from '../juego'
import { Av, Boton, Hoja } from '../ui/piezas'
import { achica } from '../ui/fotos'
import { olvida } from './acceso/borrador'
import { BotonCompartir, BotonCopiar, Clave, Etiqueta, Llave } from './acceso/campos'
import { textoInvitacion } from './acceso/compartir'
import { COPIA } from './acceso/textos'
import { FormaMeta } from './ajustes/FormaMeta'
import './Ajustes.css'

type Abierta = { cual: 'llave' } | { cual: 'codigo' } | { cual: 'sacar' } | { cual: 'salir' } | { cual: 'meta'; tipo: Tipo }

export function Ajustes() {
  const { e, yo } = useJuego()
  const [abierta, setAbierta] = useState<Abierta | null>(null)
  const cierra = () => setAbierta(null)
  const falta = (['constancia', 'largo'] as const).find((t) => !yo.metas.some((m) => m.tipo === t))
  const editando = abierta?.cual === 'meta' ? abierta.tipo : null
  return <main className="app s-ajustes k-campos">
    <div className="top"><a className="regresa" href="#hoy"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3L5 10l7 7" /></svg>Hoy</a></div>
    <h1>Ajustes</h1>
    <MiFoto />

    <section><h2>{e.grupo.nombre}</h2><div className="tarjeta"><p className="l centro">Código del grupo</p><Clave valor={e.grupo.codigo} />
      {e.gente.length < 12 ? <><BotonCompartir texto={textoInvitacion(e.grupo.nombre, e.grupo.codigo)}>Invitar</BotonCompartir><BotonCopiar texto={e.grupo.codigo}>Copiar código</BotonCopiar></> : <p className="chico centro">El grupo ya está lleno. Caben 12 personas.</p>}
      <button type="button" className="link" onClick={() => setAbierta({ cual: 'codigo' })}>Cambiar el código</button></div>
      {e.gente.length > 2 && <button type="button" className="link" onClick={() => setAbierta({ cual: 'sacar' })}>Sacar a alguien del grupo</button>}</section>

    <section><h2>Mis metas</h2><div className="lista">{yo.metas.map((m) => <FichaMeta key={m.id} m={m} alCambiar={() => setAbierta({ cual: 'meta', tipo: m.tipo })} />)}
      {falta && <button type="button" className="btn quiet" onClick={() => setAbierta({ cual: 'meta', tipo: falta })}>{falta === 'largo' ? 'Agregar una de largo plazo' : 'Agregar una de constancia'}</button>}</div></section>

    <section><h2>Cómo se juega</h2><a className="btn quiet" href="#tutorial">Ver el tutorial</a></section>

    <section><h2>Mi llave</h2><p className="chico">Con ella entras desde otro celular. No la guardamos escrita, así que no te la podemos volver a enseñar. Si la perdiste, saca otra.</p>
      <button type="button" className="btn quiet" onClick={() => setAbierta({ cual: 'llave' })}>Sacar otra llave</button></section>

    <section><h2>Salir del grupo</h2><p className="chico">Se borra todo lo tuyo y no se puede deshacer.</p>
      <button type="button" className="btn quiet peligro" onClick={() => setAbierta({ cual: 'salir' })}>Salir y borrar todo</button></section>

    <Hoja abierta={!!editando} alCerrar={cierra} titulo={editando ? (yo.metas.some((m) => m.tipo === editando) ? 'Cambiar mi meta' : COPIA[editando].titulo) : undefined} cerrar="Mejor no">
      {editando && <FormaMeta tipo={editando} meta={yo.metas.find((m) => m.tipo === editando)} alGuardar={cierra} />}
    </Hoja>
    <HojaCodigo abierta={abierta?.cual === 'codigo'} alCerrar={cierra} />
    <HojaSacar abierta={abierta?.cual === 'sacar'} alCerrar={cierra} />
    <HojaLlave abierta={abierta?.cual === 'llave'} alCerrar={cierra} />
    <HojaSalir abierta={abierta?.cual === 'salir'} alCerrar={cierra} />
  </main>
}

function MiFoto() {
  const { yo, cambiaAvatar, toast } = useJuego()
  const [va, setVa] = useState(false)
  return <div className="cara"><label aria-busy={va}><Av p={yo} /><span className="t">{va ? 'Subiendo…' : yo.avatar ? 'Cambiar mi foto' : 'Poner mi foto'}</span>
    <input className="vh" type="file" accept="image/*" disabled={va} onChange={async (ev) => {
      const f = ev.target.files?.[0]
      ev.target.value = ''
      if (!f) return
      setVa(true)
      try {
        const foto = await achica(f, 480, true).catch(() => null)
        if (!foto) toast('No pude abrir esa foto. Prueba con otra.')
        else if (await cambiaAvatar(foto)) toast('Ya quedó tu foto')
      } finally { setVa(false) }
    }} /></label><b className="nm">{yo.nombre}</b></div>
}

function FichaMeta({ m, alCambiar }: { m: Meta; alCambiar: () => void }) {
  const { e } = useJuego()
  // Con la racha en juego la base no deja cambiar la meta.
  const rescate = e.rescates.find((r) => r.meta === m.id && !['salvado', 'perdido'].includes(r.estado))
  return <div className="tarjeta ficha"><div><Etiqueta tipo={m.tipo} /><h3>{m.titulo}</h3></div>
    <dl>{m.mes && <div><dt>Este mes</dt><dd>{m.mes}</dd></div>}<div><dt>Confianza</dt><dd>{m.confianza} de 10</dd></div><div><dt>La pruebas con</dt><dd>{m.prueba}</dd></div></dl>
    {rescate ? <p className="chico">Primero resuelve tu racha. <a href={`#racha/${rescate.id}`}>Ver qué falta</a></p> : <button type="button" className="btn quiet" onClick={alCambiar}>Cambiar<span className="vh"> {m.titulo}</span></button>}</div>
}

function HojaLlave({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { haz } = useJuego()
  const [llave, setLlave] = useState('')
  const [mal, setMal] = useState('')
  const cierra = () => { setLlave(''); setMal(''); alCerrar() }
  return <Hoja abierta={abierta} alCerrar={cierra} titulo={llave ? 'Tu llave nueva' : '¿Sacar otra llave?'} cerrar={llave ? 'Ya la guardé' : 'Mejor no'}>
    {llave ? <><p className="chico">Guárdala ahora. Al cerrar ya no la vas a ver. No se la pases a nadie.</p><Llave llave={llave} /></>
      : <><p className="chico">La anterior deja de servir y se cierran tus otros aparatos. Úsala si perdiste tu celular.</p>
        <Boton accion={async () => { setMal(''); const r = await haz('nueva_llave', {}); if (r.ok) setLlave(r.r); else setMal('No se pudo sacar. Inténtalo otra vez.') }}>Sí, sacar otra</Boton><p className="err" role="status">{mal}</p></>}
  </Hoja>
}

function HojaCodigo({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { haz, toast } = useJuego()
  return <Hoja abierta={abierta} alCerrar={alCerrar} titulo="¿Cambiar el código?" cerrar="Mejor no">
    <p>El de ahora deja de servir, también en las invitaciones que ya mandaste. Quien ya está en el grupo sigue igual.</p>
    <Boton accion={async () => { if ((await haz('cambiar_codigo', {})).ok) { toast('Listo. Ya hay código nuevo.'); alCerrar() } }}>Sí, cambiarlo</Boton>
  </Hoja>
}

function HojaSacar({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { e, haz, nube, toast } = useJuego()
  const hacen = Math.max(2, Math.floor((e.gente.length - 1) / 2) + 1)
  const vota = async (id: string, nombre: string, quiero: boolean) => {
    const r = await haz('sacar', { a_quien: id, quiero })
    if (!r.ok) return
    if (r.r) { nube.vacia(`${e.grupo.id}/${id}`).catch(() => {}); toast(`${nombre} salió del grupo. El código cambió.`); alCerrar() } else toast(quiero ? 'Va tu voto.' : 'Quitaste tu voto.')
  }
  return <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Sacar a alguien" cerrar="Cerrar">
    <p>Se necesitan {hacen} votos y duran siete días. A quien sale se le borra todo y ya no ve las fotos. Esa persona no ve los votos.</p>
    <div className="lista">{e.gente.filter((g) => g.id !== e.yo).map((g) => {
      const f = e.fuera.find((x) => x.para === g.id)
      return <Boton key={g.id} clase={f?.mio ? 'btn' : 'btn quiet'} accion={() => vota(g.id, g.nombre, !f?.mio)}>{f?.mio ? `Quitar mi voto contra ${g.nombre}` : `Votar por sacar a ${g.nombre}`}{f ? ` (${f.votos} de ${hacen})` : ''}</Boton>
    })}</div>
  </Hoja>
}

function HojaSalir({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { e, haz, nube } = useJuego()
  const [mal, setMal] = useState('')
  const [sinFotos, setSinFotos] = useState(false)
  const cierra = () => { setMal(''); setSinFotos(false); alCerrar() }
  const sale = async (aunque: boolean) => {
    setMal('')
    // Las fotos van primero: ya fuera del grupo no hay permiso para borrarlas.
    try { await nube.vacia(`${e.grupo.id}/${e.yo}`) } catch {
      if (!aunque) { setSinFotos(true); return setMal('No pudimos borrar tus fotos. Sigues en el grupo.') }
    }
    olvida()
    const r = await haz('borrarme', {})
    if (!r.ok) setMal('No se pudo salir. Inténtalo otra vez.')
  }
  return <Hoja abierta={abierta} alCerrar={cierra} titulo="¿Salir y borrar todo?" cerrar="Mejor me quedo">
    <p>Se borran tu perfil, tus metas, tu racha, tus fotos, tus monedas y tus cartas. Tu llave deja de servir.</p>
    <p><b>No se puede deshacer.</b>{e.gente.length === 1 && ' Como solo quedas tú, el grupo también se borra.'}</p>
    <Boton clase="btn peligro" espera="Borrando…" accion={() => sale(false)}>{sinFotos ? 'Intentar otra vez' : 'Sí, borrar todo'}</Boton>
    {sinFotos && <Boton clase="link" espera="Borrando…" accion={() => sale(true)}>Salir aunque mis fotos se queden guardadas</Boton>}
    <p className="err" role="status">{mal}</p>
  </Hoja>
}
