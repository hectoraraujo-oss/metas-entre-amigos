import { useSyncExternalStore } from 'react'
import { hayNube } from '../../api/nube'

export const esDemo = new URLSearchParams(location.search).has('demo') || !hayNube
const ua = navigator.userAgent
export const esIphone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const instalada = () => (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches
/** Navegador metido en otra app (Instagram, WhatsApp...). Ahí no existe Agregar a inicio. */
export const navegadorInterno = esIphone && (/Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|Twitter|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|Pinterest|Telegram|GSA\//i.test(ua) || !/Safari\//.test(ua))
/** En iPhone lo que guarda Safari no pasa a la app instalada: hay que instalar antes de registrarse. */
export const pideInstalar = () => !esDemo && esIphone && !instalada()

// Chrome avisa que se puede instalar apenas abre la página, antes de que exista la pantalla. Por eso se escucha desde aquí.
interface EventoInstalar extends Event { prompt(): Promise<unknown> }
let evento: EventoInstalar | null = null
const oyentes = new Set<() => void>()
const pon = (e: EventoInstalar | null) => { evento = e; oyentes.forEach((f) => f()) }
if (!esDemo) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pon(e as EventoInstalar) })
  addEventListener('appinstalled', () => pon(null))
}
const oye = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
/** Abre el aviso de instalación, o null si este navegador no lo ofrece. */
export function useInstalar() {
  const e = useSyncExternalStore(oye, () => evento)
  return e && (async () => { pon(null); try { await e.prompt() } catch { /* ya se había usado */ } })
}
