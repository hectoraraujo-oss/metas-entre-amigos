// Modo demo: el juego completo dentro del navegador, con las mismas reglas que la nube.
// Sirve para jugar sin internet y para probar con cinco personas desde un solo aparato.
import { PGlite } from '@electric-sql/pglite'
import falsa from './falsa-nube.sql?raw'
import juego from '../../supabase/migrations/0001_juego.sql?raw'
import type { DatosMeta, Estado } from './tipos'
import { Aviso, type Nube } from './nube'

export interface Demo extends Nube {
  personas: { uid: string; nombre: string }[]
  soy(uid: string): void
  yo(): string
  avanza(horas: number): Promise<void>
  /** Regala monedas y una carta de cada una, para probar */
  regala(): Promise<void>
  reinicia(): Promise<void>
}

const uid = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const c = (titulo: string, dias: number, hoy: number, confianza: number, prueba: string): DatosMeta => ({ tipo: 'constancia', titulo, dias, hoy, confianza, prueba })
const l = (titulo: string, mes: string, chica: string, etapa: 'cero' | 'empece' | 'deje', confianza: number, prueba: string): DatosMeta => ({ tipo: 'largo', titulo, mes, chica, etapa, confianza, prueba })
const GENTE = [
  { nombre: 'Memo', frenos: ['suelto', 'perfecto'], metas: [c('Hacer ejercicio', 3, 2, 6, 'Mi reloj'), l('Hacer una app', 'Un prototipo', 'Decidir las pantallas', 'empece', 7, 'Captura de pantalla')] },
  { nombre: 'Beto', frenos: ['olvido'], metas: [c('Leer', 4, 0, 5, 'La página')] },
  { nombre: 'Lalo', frenos: ['tiempo'], metas: [c('Ir al gimnasio', 4, 1, 4, 'El lugar')] },
  { nombre: 'Dani', frenos: ['perfecto'], metas: [l('Tocar la guitarra', 'Tres canciones', 'Terminar la primera', 'deje', 3, 'Video')] },
  { nombre: 'Caro', frenos: ['tiempo', 'solo'], metas: [l('Terminar la tesis', 'El capítulo 2', 'Dos páginas', 'deje', 3, 'Captura')] },
]

/** Foto de muestra dibujada aquí mismo, para no depender de internet. */
function muestra(color: string, texto: string) {
  const k = document.createElement('canvas')
  k.width = k.height = 480
  const x = k.getContext('2d')!
  x.fillStyle = color; x.fillRect(0, 0, 480, 480)
  x.fillStyle = 'rgba(23,23,26,.14)'
  for (let i = 0; i < 9; i++) { x.beginPath(); x.arc((i * 173) % 480, (i * 97) % 480, 40 + (i % 3) * 30, 0, 7); x.fill() }
  x.fillStyle = '#17171a'; x.font = '800 44px "Bricolage Grotesque Variable", sans-serif'; x.textAlign = 'center'; x.fillText(texto, 240, 250)
  return k.toDataURL('image/jpeg', 0.8)
}

// Una sola base por pestaña: dos sobre los mismos datos se traban.
let unica: Promise<Demo> | null = null
export const nubeDemo = () => (unica ??= abre().catch((x) => { unica = null; throw x }))

async function abre(): Promise<Demo> {
  // Si los datos guardados se dañaron, se empieza con unos limpios.
  const abreBase = (n: number) => PGlite.create(`idb://metas-demo-${n}`, { relaxedDurability: true })
  let n0 = Number(localStorage.getItem('demo-n') ?? 1)
  const db = await abreBase(n0).catch(() => { localStorage.setItem('demo-n', String(++n0)); return abreBase(n0) })
  let yo = localStorage.getItem('demo-yo') ?? uid(1)
  const como = async <T,>(quien: string, fn: string, args: object): Promise<T> => {
    const a = Object.entries(args)
    try {
      return await db.transaction(async (tx) => {
        await tx.exec('set local role authenticated')
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [quien])
        const r = await tx.query<{ r: T }>(`select public.${fn}(${a.map(([k], i) => k + ' => $' + (i + 1)).join(', ')}) as r`, a.map(([, v]) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v)))
        return r.rows[0].r
      })
    } catch (e) {
      const x = e as { code?: string; message: string }
      if (x.code !== 'P0001') console.error(fn, args, x)
      throw new Aviso(x.code === 'P0001' ? x.message : 'Algo falló. Inténtalo otra vez.', x.code === 'P0001')
    }
  }
  const lista = async () => (await db.query<{ ok: boolean }>(`select to_regclass('public.demo_lista') is not null as ok`)).rows[0].ok
  const reloj = (sql: string) => db.exec(`update juego.reloj set ajuste = ${sql}`)

  async function siembra() {
    await db.exec(falsa)
    await db.exec(juego)
    await db.exec('create table public.demo_fotos (ruta text primary key, datos text not null)')
    // Arranca un miércoles a las 10 de la mañana, con dos semanas jugadas.
    const lunes = `date_trunc('week', now() at time zone 'America/Mexico_City') at time zone 'America/Mexico_City'`
    const pon = (dia: number, hora: number) => reloj(`(${lunes} - interval '7 days' + interval '${dia} days ${hora} hours') - now()`)
    await pon(0, 9)
    const { codigo } = await como<{ codigo: string }>(uid(1), 'crear_grupo', { grupo: 'Los cuates', datos: GENTE[0] })
    for (let i = 1; i < GENTE.length; i++) await como(uid(i + 1), 'entrar', { codigo_: codigo, datos: GENTE[i] })
    const colores = ['#ffd21f', '#a77bff', '#3fd67c', '#3fa9ff', '#ff6fa8']
    const sube = async (i: number, tipo: 'constancia' | 'largo', valida: number | null) => {
      const e = await como<Estado>(uid(i), 'estado', {})
      const p = e.gente.find((g) => g.id === e.yo)!
      const m = p.metas.find((t) => t.tipo === tipo)!
      const g = (await db.query<{ grupo: string }>('select grupo from juego.miembros where id = $1', [p.id])).rows[0].grupo
      const ruta = `${g}/${p.id}/${crypto.randomUUID()}.jpg`
      await db.query('insert into public.demo_fotos values ($1, $2)', [ruta, muestra(colores[i - 1], m.titulo)])
      const f = await como<string>(uid(i), 'subir_foto', { tipo_: 'meta', ref_: m.id, archivo_: ruta })
      if (valida) await como(uid(valida), 'validar', { foto_: f, vale_: true, estampa_: ['reloj', 'libro', 'pesa', 'guitarra', 'lapiz'][valida - 1], x_: 72, y_: 28, peso_ok_: null })
    }
    const plan: [number, [number, 'constancia' | 'largo'][]][] = [
      [0, [[1, 'constancia'], [2, 'constancia'], [3, 'constancia']]], [1, [[2, 'constancia'], [3, 'constancia'], [4, 'largo']]], [2, [[1, 'constancia'], [2, 'constancia'], [1, 'largo']]],
      [3, [[3, 'constancia'], [2, 'constancia']]], [4, [[1, 'constancia'], [3, 'constancia']]],
      [7, [[1, 'constancia'], [2, 'constancia'], [3, 'constancia']]], [8, [[1, 'constancia'], [2, 'constancia'], [4, 'largo']]],
    ]
    for (const [d, suben] of plan) {
      await pon(d, 9)
      for (const [i, t] of suben) await sube(i, t, (i % 5) + 1)
      if (d === 1) { await como(uid(2), 'proponer_comun', { titulo_: 'Sin refresco' }); const e = await como<Estado>(uid(1), 'estado', {}); for (const i of [1, 3, 4, 5]) await como(uid(i), 'entrar_comun', { comun_: e.comunes[0].id }) }
      if (d >= 7) { const e = await como<Estado>(uid(1), 'estado', {}); for (const i of [1, 2, 3, 4, 5]) await como(uid(i), 'responder_comun', { comun_: e.comunes[0].id, cumplio_: true }) }
    }
    await pon(9, 8)
    await sube(2, 'constancia', null)
    await sube(3, 'constancia', 1)
    const e = await como<Estado>(uid(3), 'estado', {})
    await como(uid(3), 'retar', { a_quien: e.gente[0].id, texto_: '200 sentadillas', vence_: new Date(new Date(e.hoy + 'T12:00:00Z').getTime() + 172_800_000).toISOString().slice(0, 10), monedas_: 200 })
    await pon(9, 10)
    await db.exec('create table public.demo_lista ()')
  }
  async function limpia() {
    await db.exec('drop schema if exists juego cascade; drop schema if exists auth cascade; drop schema public cascade; create schema public;')
    for (const rol of ['anon', 'authenticated']) await db.exec(`do $$ begin if exists (select 1 from pg_roles where rolname = '${rol}') then drop owned by ${rol}; drop role ${rol}; end if; end $$`)
  }
  if (!(await lista())) { await limpia(); await siembra() }

  return {
    personas: GENTE.map((g, i) => ({ uid: uid(i + 1), nombre: g.nombre })).concat({ uid: uid(9), nombre: 'Alguien nuevo' }),
    yo: () => yo,
    soy(u) { yo = u; localStorage.setItem('demo-yo', u) },
    async avanza(horas) { await reloj(`ajuste + interval '${Math.round(horas)} hours'`) },
    async regala() {
      await db.query(`select juego.paga(miembro, 500, 'demo'), juego.da_carta(miembro, 'salvar'), juego.da_carta(miembro, 'pausar'), juego.da_carta(miembro, 'extra'), juego.da_carta(miembro, 'robo'), juego.da_carta(miembro, 'peso'), juego.da_carta(miembro, 'mordida') from juego.aparatos where uid = $1`, [yo])
    },
    async reinicia() {
      await limpia()
      localStorage.removeItem('demo-yo'); yo = uid(1)
      await siembra()
    },
    estado: () => como<Estado | null>(yo, 'estado', {}),
    llama: (accion, args) => como(yo, accion, args),
    async sube(ruta, foto) {
      const datos = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(foto) })
      await db.query('insert into public.demo_fotos values ($1, $2) on conflict do nothing', [ruta, datos])
    },
    async liga(ruta) {
      const r = await db.query<{ datos: string }>('select datos from public.demo_fotos where ruta = $1', [ruta])
      if (!r.rows[0]) throw new Aviso('Sin foto')
      return r.rows[0].datos
    },
    async quita(rutas) { for (const r of rutas) await db.query('delete from public.demo_fotos where ruta = $1', [r]) },
    async vacia(carpeta) { await db.query(`delete from public.demo_fotos where ruta like $1 || '/%'`, [carpeta]) },
  }
}
