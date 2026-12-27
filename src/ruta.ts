import { useSyncExternalStore } from 'react'

// Direcciones simples: #hoy, #resumen, #racha/ID. El botón de atrás del celular funciona solo.
export type Pagina = 'hoy' | 'resumen' | 'cartas' | 'retos' | 'grupo' | 'racha' | 'cierre' | 'ajustes' | 'tutorial'
export const ir = (p: Pagina, id?: string) => { location.hash = id ? `${p}/${id}` : p }
const oye = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export function useRuta() {
  const h = useSyncExternalStore(oye, () => location.hash.slice(1))
  const [pagina, id = ''] = h.split('/')
  return { pagina: (pagina || 'hoy') as Pagina, id }
}
