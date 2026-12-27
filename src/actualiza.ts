// Cuando hay versión nueva, la app se recarga sola, pero nunca a media foto ni a medio registro.
import { registerSW } from 'virtual:pwa-register'

let subiendo = 0
/** Mientras esto no termine, la app no se recarga. */
export async function mientras<T>(p: Promise<T>): Promise<T> {
  subiendo++
  try { return await p } finally { subiendo-- }
}

export function vigilaVersion() {
  let lista = false
  let registro: ServiceWorkerRegistration | undefined
  const libre = () => !subiendo && !document.querySelector('dialog[open], .s-acceso, .s-tutor')
  const cambia = registerSW({
    immediate: true,
    onNeedRefresh() { lista = true; if (document.visibilityState === 'hidden' || performance.now() < 8000) intenta() },
    onRegisteredSW(_, r) { registro = r },
  })
  const intenta = () => { if (lista && libre()) void cambia(true) }
  // Un iPhone puede dejar la app abierta por días: se revisa cada vez que regresas a ella.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registro?.update().catch(() => {})
    intenta()
  })
}
