import { diasEntre, nombreDia } from '../../juego'

/** "hoy", "mañana", "el viernes" o "el viernes 9 de enero" */
export function cuando(hoy: string, dia: string): string {
  const n = diasEntre(hoy, dia)
  if (n === 0) return 'hoy'
  if (n === 1) return 'mañana'
  if (n > 1 && n < 7) return `el ${nombreDia(dia)}`
  return `el ${nombreDia(dia)} ${Number(dia.slice(8))} de ${new Date(dia + 'T12:00:00Z').toLocaleDateString('es-MX', { month: 'long', timeZone: 'UTC' })}`
}

/** Cuánto falta. El reto vence cuando se acaba su día, en hora de México. */
export function queda(ahora: string, hoy: string, vence: string): string {
  const n = diasEntre(hoy, vence)
  if (n > 1) return `Te quedan ${n} días.`
  if (n === 1) return 'Tienes hoy y mañana.'
  const h = 24 - Number(new Date(ahora).toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Mexico_City' }))
  return h <= 1 ? 'Te queda menos de una hora.' : `Se acaba hoy. Te quedan unas ${h} horas.`
}
