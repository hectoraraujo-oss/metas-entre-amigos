// Lo que este aparato ya enseñó, para no celebrar dos veces lo mismo. Nada del juego vive aquí.
export function lee(clave: string): string[] | null {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(clave) ?? 'null')
    return Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : null
  } catch { return null }
}
export function guarda(clave: string, ids: string[]) {
  try { localStorage.setItem(clave, JSON.stringify(ids)) } catch { /* sin espacio o en modo privado: solo se olvida */ }
}
