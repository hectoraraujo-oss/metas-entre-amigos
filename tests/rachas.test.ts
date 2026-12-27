import { expect, test } from 'vitest'
import { constancia, grupoDe, largo, type J } from './juego'

const abierto = async (p: J) => (await p.estado()).rescates[0]

test('una foto al día y solo una', async () => {
  const { g: [a] } = await grupoDe(2)
  await a.foto()
  await expect(a.foto()).rejects.toThrow('Ya subiste la de hoy')
})

test('nadie valida la suya y nadie valida dos veces', async () => {
  const { g: [a, b, c] } = await grupoDe(3)
  const f = await a.foto()
  await expect(a.vale(f)).rejects.toThrow('La tuya la valida alguien más')
  await b.vale(f)
  await expect(c.vale(f)).rejects.toThrow('Alguien ya la revisó')
  expect((await a.estado()).monedas).toBe(50)
})

test('si nadie contesta en 24 horas, cuenta', async () => {
  const { g: [a], ponHora } = await grupoDe(2)
  await a.foto()
  await ponHora('2027-01-05T08:59')
  expect((await a.meta()).racha).toBe(0)
  await ponHora('2027-01-05T09:01')
  expect((await a.meta()).racha).toBe(1)
})

test('si piden otra, se puede reponer hasta el mediodía siguiente', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(7)], [constancia(1)]])
  await b.otra(await a.foto())
  await ponHora('2027-01-05T10:00')
  expect(await abierto(a)).toBeUndefined()
  await b.vale(await a.foto())
  const fotos = (await a.estado()).fotos.filter((f: J) => f.estado === 'vale')
  expect(fotos[0].dia).toBe('2027-01-04')
  await a.foto() // la de hoy sigue libre
})

test('fallar un día no tumba la racha si todavía alcanza la semana', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(3)], [constancia(1)]])
  await b.vale(await a.foto())
  await ponHora('2027-01-08T09:00') // viernes, faltan 2 y quedan 3 días
  expect(await abierto(a)).toBeUndefined()
  expect((await a.meta()).racha).toBe(1)
})

async function enPeligro(n = 3) {
  const j = await grupoDe(n, [[constancia(5)], [constancia(1)], [constancia(1)]])
  const [a, b] = j.g
  await b.vale(await a.foto())
  await j.ponHora('2027-01-05T09:00')
  await b.vale(await a.foto())
  await j.ponHora('2027-01-08T08:00') // viernes: lleva 2, quedan 3. Alcanza justo.
  expect(await abierto(a)).toBeUndefined()
  await j.ponHora('2027-01-09T08:00') // sábado: ya no
  return j
}

test('el grupo pone la condición, la cumple y la racha sigue', async () => {
  const { g: [a, b, c] } = await enPeligro()
  let r = await abierto(a)
  expect(r.estado).toBe('votando')
  expect(r.racha).toBe(2)
  await expect(a.llama('proponer', { rescate_: r.id, texto_: 'Nada' })).rejects.toThrow('Tu condición la pone el grupo')
  await b.llama('proponer', { rescate_: r.id, texto_: '100 sentadillas' })
  r = await abierto(a)
  await c.llama('votar', { propuesta_: r.propuestas[0].id })
  r = await abierto(a)
  expect(r.estado).toBe('oferta') // votaron todos, cierra antes
  expect(r.condicion).toBe('100 sentadillas')
  await a.llama('responder_rescate', { rescate_: r.id, acepta: true })
  await b.vale(await a.sube('rescate', r.id))
  expect((await abierto(a)).estado).toBe('salvado')
  expect((await a.meta()).racha).toBe(2)
})

test('si nadie propone, la condición la pone un personaje al mediodía', async () => {
  const { g: [a], ponHora } = await enPeligro()
  await a.estado() // alguien abre la app a las 8 y arranca la votación
  await ponHora('2027-01-09T11:59')
  expect((await abierto(a)).estado).toBe('votando')
  await ponHora('2027-01-09T12:00')
  const r = await abierto(a)
  expect(r.estado).toBe('oferta')
  expect(r.condicion).toMatch(/20 minutos/)
})

test('soltarla o dejar pasar el día la regresa a cero y guarda la mejor', async () => {
  const uno = await enPeligro()
  await uno.g[0].llama('responder_rescate', { rescate_: (await abierto(uno.g[0])).id, acepta: false })
  expect(await uno.g[0].meta()).toMatchObject({ racha: 0, mejor: 2 })
  const dos = await enPeligro()
  await abierto(dos.g[0])
  await dos.ponHora('2027-01-10T00:01')
  expect(await dos.g[0].meta()).toMatchObject({ racha: 0, mejor: 2 })
})

test('una prueba enviada a tiempo no se vence por esperar respuesta', async () => {
  const { g: [a, b, c], ponHora } = await enPeligro()
  let r = await abierto(a)
  await b.llama('proponer', { rescate_: r.id, texto_: 'Corre 3 km' })
  r = await abierto(a)
  await c.llama('votar', { propuesta_: r.propuestas[0].id })
  await a.llama('responder_rescate', { rescate_: r.id, acepta: true })
  await a.sube('rescate', r.id)
  await ponHora('2027-01-10T09:00')
  expect((await a.meta()).racha).toBe(2)
})

test('la carta Salvar racha libra de la condición', async () => {
  const { g: [a], db } = await enPeligro()
  await expect(a.llama('usar_carta', { carta_: 'salvar', a_quien: null, texto_: null })).rejects.toThrow('No tienes esa carta')
  await db.query(`select juego.da_carta($1, 'salvar')`, [a.id])
  await a.estado()
  await a.llama('usar_carta', { carta_: 'salvar', a_quien: null, texto_: null })
  expect((await abierto(a)).estado).toBe('salvado')
  expect((await a.estado()).cartas).toEqual({})
})

test('hay un solo rescate por mes; el segundo solo se salva con carta', async () => {
  const { g: [a, b, c], ponHora } = await enPeligro()
  let r = await abierto(a)
  await b.llama('proponer', { rescate_: r.id, texto_: 'Corre 3 km' })
  r = await abierto(a)
  await c.llama('votar', { propuesta_: r.propuestas[0].id })
  await a.llama('responder_rescate', { rescate_: r.id, acepta: true })
  await b.vale(await a.sube('rescate', r.id))
  await ponHora('2027-01-13T09:00') // siguiente semana, miércoles: pide 5, lleva 0, quedan 5
  expect((await abierto(a)).id).toBe(r.id)
  await ponHora('2027-01-14T09:00')
  expect((await abierto(a)).estado).toBe('solo_carta')
})

test('sin racha no hay nada que rescatar', async () => {
  const { g: [a], ponHora } = await grupoDe(2, [[constancia(7)], [constancia(1)]])
  await ponHora('2027-01-05T09:00')
  expect(await abierto(a)).toBeUndefined()
  expect((await a.meta()).semanas[0].estado).toBe('perdida')
})

test('largo plazo: una foto por semana y se pierde hasta que termina', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[largo()], [constancia(1)]])
  await b.vale(await a.foto('largo'))
  await ponHora('2027-01-05T09:00')
  await expect(a.foto('largo')).rejects.toThrow('Ya subiste la de esta semana')
  expect((await a.meta('largo')).semanas[0].estado).toBe('cumplida')
  await ponHora('2027-01-17T23:00')
  expect(await abierto(a)).toBeUndefined()
  await ponHora('2027-01-18T09:00')
  expect(await abierto(a)).toMatchObject({ estado: 'votando', lunes: '2027-01-11', racha: 1 })
})

test('quien entra a media semana solo debe los días que quedan', async () => {
  const { g: [a] } = await grupoDe(1, [[constancia(5)]], '2027-01-09T12:00') // sábado
  const s = (await a.meta()).semanas
  expect(s.map((x: J) => x.dias)).toEqual([2, 5])
  expect(await abierto(a)).toBeUndefined()
})

test('cumplir el plan completo da un paquete, y solo uno', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(2), largo()], [constancia(1)]])
  await b.vale(await a.foto())
  await ponHora('2027-01-05T09:00')
  await b.vale(await a.foto())
  expect((await a.estado()).paquetes).toHaveLength(0) // falta la de largo plazo
  await b.vale(await a.foto('largo'))
  expect((await a.estado()).paquetes).toMatchObject([{ motivo: 'plan' }])
  await ponHora('2027-01-06T09:00')
  await b.vale(await a.foto())
  expect((await a.estado()).paquetes).toHaveLength(1)
})

test('quien regresa tras una semana gana paquete y protección', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(5)], [constancia(1)]])
  await b.vale(await a.foto())
  await ponHora('2027-01-16T09:00')
  expect((await a.yo()).sin_subir).toBe(12)
  await b.vale(await a.foto())
  const e = await a.estado()
  expect(e.paquetes.map((p: J) => p.motivo)).toContain('regreso')
  expect((await a.yo()).protegido).toBe(true)
})

test('la meta de la semana se puede bajar el lunes, no a la mitad', async () => {
  const { g: [a], ponHora } = await grupoDe(2, [[constancia(5)], [constancia(1)]])
  const id = (await a.meta()).id
  const pon = (lunes_: string, dias_: number) => a.llama('poner_semana', { meta_: id, lunes_, dias_, chica_: null })
  await pon('2027-01-04', 4)
  await ponHora('2027-01-05T09:00')
  await expect(pon('2027-01-04', 1)).rejects.toThrow('Solo le puedes bajar el lunes')
  await expect(pon('2027-01-11', 3)).rejects.toThrow('no se puede cambiar')
  await ponHora('2027-01-10T20:00') // domingo: ya se puede la siguiente
  await pon('2027-01-11', 3)
  await ponHora('2027-01-11T09:00')
  expect((await a.meta()).semanas.at(-1)).toMatchObject({ lunes: '2027-01-11', dias: 3 })
})

test('si nadie abre la app en semanas, se pone al día sin tronar', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(3), largo()], [constancia(2)]])
  await b.vale(await a.foto())
  await ponHora('2027-03-10T09:00')
  const e = await a.estado()
  expect((await a.meta()).racha).toBe(0)
  expect(e.lunes).toBe('2027-03-08')
  await b.vale(await a.foto())
  expect((await a.meta()).racha).toBe(1)
})
