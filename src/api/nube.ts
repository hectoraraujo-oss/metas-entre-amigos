import type { SupabaseClient } from '@supabase/supabase-js'
import type { Accion, Acciones, Estado } from './tipos'

/** Error con mensaje que se le puede enseñar a la persona tal cual. */
export class Aviso extends Error {
  /** true si las reglas del juego dijeron que no. Si es false pudo ser la red, y no se sabe si se guardó. */
  juego: boolean
  constructor(texto: string, juego = false) { super(texto); this.juego = juego }
}

export interface Nube {
  /** null si este aparato todavía no entra a un grupo */
  estado(): Promise<Estado | null>
  llama<A extends Accion>(accion: A, args: Acciones[A][0]): Promise<Acciones[A][1]>
  sube(ruta: string, foto: Blob): Promise<void>
  /** Direcciones temporales para pintar las fotos */
  liga(ruta: string): Promise<string>
  quita(rutas: string[]): Promise<void>
  /** Borra todo lo que haya en la carpeta de una persona. Falla si algo se quedó. */
  vacia(carpeta: string): Promise<void>
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const LLAVE = import.meta.env.VITE_SUPABASE_KEY as string | undefined
export const hayNube = Boolean(URL_ && LLAVE)

const SIN_RED = 'No hay conexión. Inténtalo otra vez.'
const traduce = (e: { message?: string; code?: string }) =>
  // P0001 son los mensajes del juego. Lo demás no le dice nada a la persona.
  new Aviso(e.code === 'P0001' && e.message ? e.message : navigator.onLine ? 'Algo falló. Inténtalo otra vez.' : SIN_RED, e.code === 'P0001')

export async function nubeReal(): Promise<Nube> {
  const { createClient } = await import('@supabase/supabase-js')
  const s: SupabaseClient = createClient(URL_!, LLAVE!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  // Le pide al celular que no borre la sesión cuando le falte espacio.
  void navigator.storage?.persist?.().catch(() => {})
  // Si no se pudo renovar por falta de red, la sesión sigue guardada. Tomarlo como "no hay" haría perder la cuenta.
  const sesion = async () => {
    const { data, error } = await s.auth.getSession()
    if (error) throw new Aviso(SIN_RED)
    return data.session
  }
  let entrando: Promise<void> | null = null
  const conSesion = async () => {
    if (await sesion()) return
    entrando ??= s.auth.signInAnonymously().then(({ error }) => { entrando = null; if (error) throw traduce(error) })
    await entrando
  }
  const ligas = new Map<string, { url: string; hasta: number }>()
  let cola: Map<string, { ok: (u: string) => void; no: (e: Error) => void }[]> | null = null
  const pide = (ruta: string) => new Promise<string>((ok, no) => {
    // Junta todas las fotos que pide la pantalla en una sola llamada.
    if (!cola) {
      cola = new Map()
      setTimeout(async () => {
        const lote = cola!
        cola = null
        const { data, error } = await s.storage.from('fotos').createSignedUrls([...lote.keys()], 3600)
        for (const [r, esperan] of lote) {
          const url = data?.find((d) => d.path === r)?.signedUrl
          if (url) ligas.set(r, { url, hasta: Date.now() + 3_300_000 })
          for (const e of esperan) if (url) e.ok(url); else e.no(traduce(error ?? {}))
        }
      }, 20)
    }
    cola.set(ruta, [...(cola.get(ruta) ?? []), { ok, no }])
  })
  return {
    async estado() {
      if (!(await sesion())) return null
      const { data, error } = await s.rpc('estado')
      if (error) throw traduce(error)
      return data as Estado | null
    },
    async llama(accion, args) {
      await conSesion()
      const { data, error } = await s.rpc(accion, args)
      if (error) throw traduce(error)
      return data
    },
    async sube(ruta, foto) {
      const { error } = await s.storage.from('fotos').upload(ruta, foto, { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (error) throw new Aviso(navigator.onLine ? 'No se pudo subir la foto. Inténtalo otra vez.' : SIN_RED)
    },
    liga(ruta) {
      const l = ligas.get(ruta)
      return l && l.hasta > Date.now() ? Promise.resolve(l.url) : pide(ruta)
    },
    async quita(rutas) {
      if (!rutas.length) return
      const { error } = await s.storage.from('fotos').remove(rutas)
      if (error) throw traduce(error)
    },
    async vacia(carpeta) {
      for (;;) {
        const { data, error } = await s.storage.from('fotos').list(carpeta, { limit: 100 })
        if (error) throw traduce(error)
        if (!data.length) return
        const { data: idas, error: mal } = await s.storage.from('fotos').remove(data.map((f) => `${carpeta}/${f.name}`))
        // Sin permiso, el almacén no da error: solo dice que borró cero.
        if (mal || !idas.length) throw traduce(mal ?? {})
      }
    },
  }
}
