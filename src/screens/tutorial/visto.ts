// Quién tiene pendiente el tutorial en este aparato. Se queda pendiente aunque cierre la app a la mitad.
const clave = (yo: string) => `tutorial-${yo}`
export const dejaTutorial = (yo: string) => { try { localStorage.setItem(clave(yo), 'pendiente') } catch { /* sin almacenamiento: solo no sale */ } }
export const cierraTutorial = (yo: string) => { try { localStorage.removeItem(clave(yo)) } catch { /* igual */ } }
export const pideTutorial = (yo: string) => { try { return localStorage.getItem(clave(yo)) === 'pendiente' } catch { return false } }
/** Ya vio cómo se consiguen los paquetes: Cartas no se lo repite al abrir el primero. */
export const yaSabePaquetes = () => { try { localStorage.setItem('cartas-como-se-consiguen', '1') } catch { /* igual */ } }
