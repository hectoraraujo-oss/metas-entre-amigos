// El estado del juego y cómo se cambia. Las pantallas solo usan esto; nunca hablan con la nube directo.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Aviso, type Nube } from './api/nube'
import { mientras } from './actualiza'
import type { Accion, Acciones, Estado, Foto, Meta, Persona, Semana } from './api/tipos'

interface Juego {
  e: Estado
  yo: Persona
  /** Ejecuta una acción y refresca. Si falla enseña el mensaje y regresa false. */
  haz<A extends Accion>(accion: A, args: Acciones[A][0]): Promise<{ ok: true; r: Acciones[A][1] } | { ok: false }>
  /** Sube la foto y la registra. */
  manda(tipo: Foto['tipo'], ref: string | null, foto: Blob): Promise<boolean>
  cambiaAvatar(foto: Blob): Promise<boolean>
  refresca(): Promise<void>
  toast(texto: string): void
  nube: Nube
}
const Ctx = createContext<Juego | null>(null)

export const useJuego = () => { const j = useContext(Ctx); if (!j) throw new Error('Falta <Partida>'); return j }

export function Partida({ nube, inicial, toast, alSalir, children }: { nube: Nube; inicial: Estado; toast: (t: string) => void; alSalir: () => void; children: ReactNode }) {
  const [e, setE] = useState(inicial)
  const vuelta = useRef(0)
  const refresca = useCallback(async () => {
    const v = ++vuelta.current
    try {
      const n = await nube.estado()
      if (v !== vuelta.current) return // llegó otra respuesta más nueva
      if (n) setE(n); else alSalir()
    } catch { /* sin red: se queda lo último que se vio */ }
  }, [nube, alSalir])

  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') void refresca() }, 20_000)
    const v = () => { if (document.visibilityState === 'visible') void refresca() }
    document.addEventListener('visibilitychange', v)
    window.addEventListener('online', v)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); window.removeEventListener('online', v) }
  }, [refresca])

  const valor = useMemo<Juego>(() => {
    const yo = e.gente.find((g) => g.id === e.yo)!
    const falla = (x: unknown) => { toast(x instanceof Aviso ? x.message : 'Algo falló. Inténtalo otra vez.'); if (!(x instanceof Aviso)) console.error(x) }
    const nueva = async (foto: Blob) => { const ruta = `${e.grupo.id}/${e.yo}/${crypto.randomUUID()}.jpg`; await mientras(nube.sube(ruta, foto)); return ruta }
    return {
      e, yo, nube, toast, refresca,
      async haz(accion, args) {
        try { const r = await nube.llama(accion, args); await refresca(); return { ok: true, r } } catch (x) { falla(x); void refresca(); return { ok: false } }
      },
      async manda(tipo, ref, foto) {
        let ruta = ''
        try {
          ruta = await nueva(foto)
          await nube.llama('subir_foto', { tipo_: tipo, ref_: ref, archivo_: ruta })
          await refresca()
          return true
        } catch (x) {
          if (ruta && x instanceof Aviso && x.juego) nube.quita([ruta]).catch(() => {})
          else if (ruta) {
            // Se cayó la red al registrar. Puede que sí haya quedado y solo se perdiera la respuesta.
            const n = await nube.estado().catch(() => null)
            if (n?.fotos.some((f) => f.archivo === ruta)) { setE(n); return true }
          }
          falla(x)
          return false
        }
      },
      async cambiaAvatar(foto) {
        try {
          const vieja = yo.avatar
          await nube.llama('poner_avatar', { archivo_: await nueva(foto) })
          if (vieja) nube.quita([vieja]).catch(() => {})
          await refresca()
          return true
        } catch (x) { falla(x); return false }
      },
    }
  }, [e, nube, toast, refresca])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

// ===== Cuentas que usan varias pantallas =====

export const suma = (dia: string, n: number) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)
export const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
/** 0 = lunes */
export const numDia = (dia: string) => (new Date(dia + 'T12:00:00Z').getUTCDay() + 6) % 7
export const nombreDia = (dia: string) => DIAS[numDia(dia)]
export const persona = (e: Estado, id: string | null) => e.gente.find((g) => g.id === id)
/** 'Tú' si soy yo, si no su nombre */
export const comoLlamar = (e: Estado, id: string | null) => (id === e.yo ? 'Tú' : persona(e, id)?.nombre ?? 'Alguien que ya no está')
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
/** "Beto, Lalo y Dani" */
export const enLista = (x: string[]) => (x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1])
export const semanaDe = (m: Meta, lunes: string): Semana | undefined => m.semanas.find((s) => s.lunes === lunes)
/** Fotos de una meta en una semana, sin las rechazadas. Las que están en espera también cuentan para no fallar. */
export const fotosDe = (e: Estado, meta: string, lunes: string) => e.fotos.filter((f) => f.tipo === 'meta' && f.meta === meta && f.estado !== 'otra' && f.dia >= lunes && f.dia <= suma(lunes, 6))
/** ¿Esta meta todavía me pide foto hoy? */
export const faltaHoy = (e: Estado, m: Meta) => {
  const s = fotosDe(e, m.id, e.lunes)
  return m.tipo === 'largo' ? s.length === 0 : !s.some((f) => f.dia === e.hoy)
}
/** La meta que manda en el ranking: constancia si hay, si no la de largo plazo */
export const metaPrincipal = (p: Persona) => p.metas.find((m) => m.tipo === 'constancia') ?? p.metas[0]
export const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Mexico_City' })
