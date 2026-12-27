// Lo que la persona va contestando al entrar. Se guarda en la pestaña por si recarga; la foto no.
import type { DatosMeta, DatosPersona, Freno, Tipo } from '../../api/tipos'

export type NombrePaso = 'grupo' | 'nombre' | 'tipos' | 'meta' | 'hoy' | 'frenos' | 'confianza' | 'prueba' | 'semana' | 'plan'
export interface Paso { n: NombrePaso; t?: Tipo }
export interface MetaConstancia { /** Una de las comunes, u 'otra' */ pick: string; propia: string; hoy: number; confianza: number; prueba: string; /** null: la sugerida */ dias: number | null }
export interface MetaLargo { titulo: string; mes: string; etapa: 'cero' | 'empece' | 'deje' | ''; confianza: number; prueba: string; chica: string }
export interface Borrador {
  modo: 'entrar' | 'crear'; codigo: string; /** El código que traía la liga cuando se guardó */ url: string
  grupo: string; nombre: string; tipos: Tipo[]; frenos: Freno[]
  constancia: MetaConstancia; largo: MetaLargo; paso: Paso | null
}
export interface Invitacion { grupo: string; gente: { nombre: string; color: number }[] }

export const VACIO: Borrador = {
  modo: 'entrar', codigo: '', url: '', grupo: '', nombre: '', tipos: [], frenos: [], paso: null,
  constancia: { pick: '', propia: '', hoy: 0, confianza: 5, prueba: '', dias: null },
  largo: { titulo: '', mes: '', etapa: '', confianza: 5, prueba: '', chica: '' },
}

const CAJON = 'metas-borrador-1'
export function lee(): Borrador | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(CAJON) ?? 'null') as Partial<Borrador> | null
    if (!x) return null
    const b: Borrador = { ...VACIO, ...x, constancia: { ...VACIO.constancia, ...x.constancia }, largo: { ...VACIO.largo, ...x.largo } }
    if (b.paso && donde(b, b.paso) < 0) b.paso = null
    return b
  } catch { return null }
}
export const guarda = (b: Borrador) => { try { sessionStorage.setItem(CAJON, JSON.stringify(b)) } catch { /* modo privado o sin espacio */ } }
export const olvida = () => { try { sessionStorage.removeItem(CAJON) } catch { /* igual */ } }

/** Los pasos que le tocan según lo que escogió. "Qué te detiene" se pregunta una sola vez. */
export function camino(b: Borrador): Paso[] {
  const tipos = (['constancia', 'largo'] as const).filter((t) => b.tipos.includes(t))
  return [
    ...(b.modo === 'crear' ? [{ n: 'grupo' } as Paso] : []), { n: 'nombre' }, { n: 'tipos' },
    ...tipos.flatMap((t, i) => (['meta', 'hoy', ...(i ? [] : ['frenos'] as const), 'confianza', 'prueba', 'semana'] as NombrePaso[]).map((n) => ({ n, t }))),
    { n: 'plan' },
  ]
}
export const donde = (b: Borrador, p: Paso) => camino(b).findIndex((x) => x.n === p.n && x.t === p.t)

/** Días para empezar, según lo que ya hace y qué tanta confianza tiene. */
export const sugiere = (hoy: number, confianza: number) =>
  hoy === 0 ? (confianza >= 8 ? 3 : confianza >= 5 ? 2 : 1) : Math.min(7, Math.max(hoy, Math.min(6, hoy + (confianza >= 8 ? 2 : confianza >= 5 ? 1 : 0))))
export const tituloDe = (c: MetaConstancia) => (c.pick === 'otra' ? c.propia : c.pick).trim()
export const diasDe = (c: MetaConstancia) => c.dias ?? sugiere(c.hoy, c.confianza)

export const datosConstancia = (c: MetaConstancia): DatosMeta => ({ tipo: 'constancia', titulo: tituloDe(c), hoy: c.hoy, confianza: c.confianza, prueba: c.prueba.trim(), dias: diasDe(c) })
export const datosLargo = (l: MetaLargo): DatosMeta => ({ tipo: 'largo', titulo: l.titulo.trim(), mes: l.mes.trim(), etapa: l.etapa || undefined, confianza: l.confianza, prueba: l.prueba.trim(), chica: l.chica.trim() })
export const arma = (b: Borrador): DatosPersona => ({
  nombre: b.nombre.trim(), frenos: b.frenos,
  metas: [...(b.tipos.includes('constancia') ? [datosConstancia(b.constancia)] : []), ...(b.tipos.includes('largo') ? [datosLargo(b.largo)] : [])],
})

export interface Falla { campo?: 'mes'; texto: string }
/** Qué le falta a un paso, o null si está completo. */
export function revisa(p: Paso, b: Borrador, inv: Invitacion | null): Falla | null {
  const di = (mal: boolean, texto: string, campo?: 'mes'): Falla | null => (mal ? { texto, campo } : null)
  const d = p.t === 'constancia', { constancia: c, largo: l } = b
  switch (p.n) {
    case 'grupo': return di(!b.grupo.trim(), 'Ponle nombre al grupo.')
    case 'nombre': {
      const yo = b.nombre.trim().toLowerCase()
      return di(!yo, 'Falta tu nombre.') ?? di(b.modo === 'entrar' && !!inv?.gente.some((g) => g.nombre.toLowerCase() === yo), 'Ya hay alguien con ese nombre en el grupo.')
    }
    case 'tipos': return di(!b.tipos.length, 'Elige al menos una.')
    case 'meta':
      if (d) return di(!c.pick, 'Elige una o escribe la tuya.') ?? di(!tituloDe(c), 'Escribe tu meta, aunque sea en borrador.')
      return di(!l.titulo.trim(), 'Escribe tu meta, aunque sea en borrador.') ?? di(!l.mes.trim(), 'Falta hasta dónde llegas este mes.', 'mes')
    case 'hoy': return di(!d && !l.etapa, 'Elige una.')
    case 'frenos': return di(!b.frenos.length, 'Marca al menos una.')
    case 'prueba': return di(!(d ? c : l).prueba.trim(), 'Dinos qué foto vas a subir.')
    case 'semana': return di(!d && !l.chica.trim(), 'Pon un avance chico.')
    default: return null
  }
}
