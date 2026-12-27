import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const lee = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type J = any

/** Un juego completo en memoria, con reloj propio. Cada persona llama como lo haría desde su celular. */
export async function nuevoJuego(fecha = '2027-01-04T09:00') {
  const db = new PGlite()
  await db.exec(lee('src/api/falsa-nube.sql'))
  await db.exec(lee('supabase/migrations/0001_juego.sql'))
  const ponHora = (f: string) => db.query(`update juego.reloj set ajuste = ($1::timestamp at time zone 'America/Mexico_City') - now()`, [f])
  await ponHora(fecha)
  let n = 0
  const llama = async (uid: string, fn: string, args: Record<string, unknown> = {}): Promise<J> =>
    db.transaction(async (tx) => {
      await tx.exec('set local role authenticated')
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid])
      const k = Object.keys(args)
      const lista = k.map((a, i) => a + ' => $' + (i + 1)).join(', ')
      const r = await tx.query(`select public.${fn}(${lista}) as r`, k.map((a) => (args[a] !== null && typeof args[a] === 'object' ? JSON.stringify(args[a]) : args[a])))
      return (r.rows[0] as J).r
    })
  const persona = () => {
    const uid = '00000000-0000-4000-8000-' + String(++n).padStart(12, '0')
    const p = {
      uid, id: '', grupo: '',
      llama: (fn: string, args?: Record<string, unknown>) => llama(uid, fn, args),
      estado: () => llama(uid, 'estado'),
      yo: async () => { const e = await p.estado(); return e.gente.find((g: J) => g.id === e.yo) },
      meta: async (tipo = 'constancia') => (await p.yo()).metas.find((m: J) => m.tipo === tipo),
      sube: async (tipo_: string, ref_: string | null) => p.llama('subir_foto', { tipo_, ref_, archivo_: `${p.grupo}/${p.id}/${crypto.randomUUID()}.jpg` }),
      foto: async (tipo = 'constancia') => p.sube('meta', (await p.meta(tipo)).id),
      vale: (foto_: string, peso_ok_: boolean | null = null) => p.llama('validar', { foto_, vale_: true, estampa_: 'libro', x_: 50, y_: 50, peso_ok_ }),
      otra: (foto_: string) => p.llama('validar', { foto_, vale_: false, estampa_: null, x_: null, y_: null, peso_ok_: null }),
      prepara: async () => {
        const { rows } = await db.query<J>('select m.id, m.grupo from juego.miembros m join juego.aparatos a on a.miembro = m.id where a.uid = $1', [uid])
        p.id = rows[0].id
        p.grupo = rows[0].grupo
      },
    }
    return p
  }
  return { db, ponHora, persona }
}

export const constancia = (dias = 3, mas = {}) => ({ tipo: 'constancia', titulo: 'Hacer ejercicio', hoy: 1, confianza: 6, prueba: 'Mi reloj', dias, ...mas })
export const largo = (mas = {}) => ({ tipo: 'largo', titulo: 'Tocar la guitarra', mes: 'Una canción', chica: 'Tres acordes', etapa: 'cero', confianza: 4, prueba: 'Video', ...mas })
const NOMBRES = ['Ana', 'Beto', 'Caro', 'Dani', 'Lalo', 'Memo', 'Nora', 'Omar', 'Pepe', 'Queta', 'Rosa', 'Saul', 'Tere']

export async function grupoDe(n: number, metas: J[][] = [], fecha?: string) {
  const j = await nuevoJuego(fecha)
  const g = Array.from({ length: n }, () => j.persona())
  const datos = (i: number) => ({ nombre: NOMBRES[i], frenos: ['suelto'], metas: metas[i] ?? [constancia()] })
  const r = await g[0].llama('crear_grupo', { grupo: 'Los cuates', datos: datos(0) })
  for (let i = 1; i < n; i++) await g[i].llama('entrar', { codigo_: r.codigo, datos: datos(i) })
  for (const p of g) await p.prepara()
  return { ...j, g, codigo: r.codigo as string, llave: r.llave as string }
}
