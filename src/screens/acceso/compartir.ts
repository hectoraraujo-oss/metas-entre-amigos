/** Deja solo letras y números. Si pegaron la liga completa, saca el código de ahí. */
export const limpia = (x: string) => (/[?&]grupo=([^&#\s]+)/i.exec(x)?.[1] ?? x).replace(/[^A-Za-z0-9]/g, '').toUpperCase()
export const enBloques = (x: string) => x.match(/.{1,4}/g) ?? []
export const ligaDe = (codigo: string) => `${location.origin}${import.meta.env.BASE_URL}${codigo ? `?grupo=${codigo}` : ''}`
export const textoInvitacion = (grupo: string, codigo: string) => `Te invito a ${grupo}. Cada quien pone su meta y entre todos cuidamos que nadie la suelte.\n${ligaDe(codigo)}\nCódigo: ${codigo}`

export async function copia(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true } catch { /* navegadores internos: se intenta a la antigua */ }
  const t = document.createElement('textarea')
  t.value = texto
  t.readOnly = true
  t.style.cssText = 'position:fixed;top:0;opacity:0'
  // Con una hoja abierta, lo de afuera no se puede seleccionar.
  ;(document.querySelector('dialog[open]') ?? document.body).append(t)
  const antes = document.activeElement as HTMLElement | null
  t.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { /* no se pudo */ }
  t.remove()
  antes?.focus()
  return ok
}
export const sePuedeCompartir = () => typeof navigator.share === 'function'
/** 'copiado' cuando el aparato no tiene menú de compartir */
export async function comparte(texto: string): Promise<'listo' | 'copiado' | 'fallo'> {
  if (sePuedeCompartir()) {
    try { await navigator.share({ text: texto }); return 'listo' } catch (x) { if ((x as Error).name === 'AbortError') return 'listo' }
  }
  return (await copia(texto)) ? 'copiado' : 'fallo'
}
