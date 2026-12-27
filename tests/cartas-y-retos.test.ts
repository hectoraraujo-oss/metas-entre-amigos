import { expect, test } from 'vitest'
import { constancia, grupoDe, type J } from './juego'

async function conCartas(quien: Record<number, string[]>, n = 3) {
  const j = await grupoDe(n, Array.from({ length: n }, () => [constancia(3)]))
  for (const [i, cs] of Object.entries(quien)) for (const c of cs) await j.db.query('select juego.da_carta($1, $2)', [j.g[+i].id, c])
  const usa = (i: number, carta_: string, a?: number, texto_: string | null = null) =>
    j.g[i].llama('usar_carta', { carta_, a_quien: a === undefined ? null : j.g[a].id, texto_ })
  return { ...j, usa }
}

test('Ratero roba una carta de ataque, nunca una que salva', async () => {
  const { g: [a, b], usa } = await conCartas({ 0: ['robo'], 1: ['salvar', 'mordida'] })
  expect(await usa(0, 'robo', 1)).toBe('mordida')
  expect((await a.estado()).cartas).toEqual({ mordida: 1 })
  expect((await b.estado()).cartas).toEqual({ salvar: 1 })
})

test('si no hay qué robar, avisa y no gasta la carta', async () => {
  const { g: [a], usa } = await conCartas({ 0: ['robo'], 1: ['salvar'] })
  await expect(usa(0, 'robo', 1)).rejects.toThrow('No gastaste la tuya')
  expect((await a.estado()).cartas).toEqual({ robo: 1 })
})

test('Ponle peso: si no lo hace, la foto cuenta pero sin monedas', async () => {
  const { g: [a, b, c], usa } = await conCartas({ 0: ['peso'] })
  await usa(0, 'peso', 1, 'Cantando')
  const f = await b.foto()
  expect((await c.estado()).fotos[0].peso).toBe('Cantando')
  await c.vale(f, false)
  expect((await b.meta()).racha).toBe(1)
  expect((await b.estado()).monedas).toBe(0)
  expect((await a.estado()).monedas).toBe(0)
})

test('Mordida: las monedas de la siguiente foto se van al atacante, la racha no se toca', async () => {
  const { g: [a, b, c], usa, ponHora } = await conCartas({ 0: ['mordida'] })
  await usa(0, 'mordida', 1)
  await c.vale(await b.foto())
  expect((await b.meta()).racha).toBe(1)
  expect((await b.estado()).monedas).toBe(0)
  expect((await a.estado()).monedas).toBe(50)
  await ponHora('2027-01-05T09:00')
  await c.vale(await b.foto())
  expect((await b.estado()).monedas).toBe(50)
})

test('un golpe por persona a la semana, y nadie a quien acaba de regresar', async () => {
  const { g: [, , c], usa, ponHora } = await conCartas({ 0: ['mordida', 'peso', 'peso'], 1: ['mordida'] })
  await usa(0, 'mordida', 2)
  await expect(usa(1, 'mordida', 2)).rejects.toThrow('ya le tocó esta semana')
  await expect(usa(0, 'peso', 0, 'Cantando')).rejects.toThrow('alguien más')
  const [, b] = [null, (await conCartas({}))] // otro juego no estorba
  expect(b.g).toHaveLength(3)
  await c.foto()
  await ponHora('2027-01-20T09:00')
  await c.foto()
  await ponHora('2027-01-21T09:30')
  await expect(usa(0, 'peso', 2, 'Cantando')).rejects.toThrow('acaba de regresar')
})

test('Pausar quita un día; Tiempo extra deja subir hasta mediodía', async () => {
  const { g: [a, b], usa, ponHora } = await conCartas({ 0: ['pausar', 'extra'] })
  await usa(0, 'pausar')
  expect((await a.meta()).semanas[0].dias).toBe(2)
  await usa(0, 'extra')
  await ponHora('2027-01-05T11:00')
  await b.vale(await a.foto())
  expect((await a.estado()).fotos[0].dia).toBe('2027-01-04')
  await a.foto()
})

test('paquetes: cuesta 300, uno por semana y primero salen las que faltan', async () => {
  const { g: [a], db } = await conCartas({ 0: ['salvar', 'pausar', 'extra', 'robo', 'peso'] })
  await expect(a.llama('comprar_paquete')).rejects.toThrow('Te faltan monedas')
  await db.query(`select juego.paga($1, 700, 'prueba')`, [a.id])
  const p = await a.llama('comprar_paquete')
  expect(await a.llama('abrir_paquete', { paquete_: p })).toBe('mordida')
  await expect(a.llama('abrir_paquete', { paquete_: p })).rejects.toThrow('ya se abrió')
  await expect(a.llama('comprar_paquete')).rejects.toThrow('Uno por semana')
  expect((await a.estado()).monedas).toBe(400)
})

async function reto() {
  const j = await grupoDe(3)
  const [a, b] = j.g
  await j.db.query(`select juego.paga($1, 200, 'prueba')`, [a.id])
  await a.llama('retar', { a_quien: b.id, texto_: '200 sentadillas', vence_: '2027-01-08', monedas_: 200 })
  const id = (await b.estado()).retos[0].id as string
  return { ...j, id }
}

test('reto cumplido: las monedas se apartan y se las lleva quien cumplió', async () => {
  const { g: [a, b, c], id } = await reto()
  expect((await a.estado()).monedas).toBe(0)
  await expect(a.llama('responder_reto', { reto_: id, acepta: true })).rejects.toThrow('ya se resolvió')
  await b.llama('responder_reto', { reto_: id, acepta: true })
  const f = await b.sube('reto', id)
  await expect(a.vale(f)).rejects.toThrow('Son tus monedas')
  await expect(a.otra(f)).rejects.toThrow('Son tus monedas')
  await c.vale(f)
  expect((await b.estado()).monedas).toBe(200)
  expect((await b.meta()).racha).toBe(0) // no cuenta para la racha
})

test('rajarse o dejarlo vencer regresa las monedas', async () => {
  const uno = await reto()
  await uno.g[1].llama('responder_reto', { reto_: uno.id, acepta: false })
  expect((await uno.g[0].estado()).monedas).toBe(200)
  expect((await uno.g[2].estado()).retos[0].estado).toBe('rajado')
  const dos = await reto()
  await dos.g[1].llama('responder_reto', { reto_: dos.id, acepta: true })
  await dos.ponHora('2027-01-08T23:00')
  expect((await dos.g[0].estado()).retos[0].estado).toBe('aceptado')
  await dos.ponHora('2027-01-09T00:01')
  const e = await dos.g[0].estado()
  expect(e.retos[0].estado).toBe('vencido')
  expect(e.monedas).toBe(200)
})

test('no se puede retar sin monedas, a uno mismo ni con números raros', async () => {
  const { g: [a, b] } = await grupoDe(2)
  const r = (o: J) => a.llama('retar', { a_quien: b.id, texto_: 'Corre 5 km', vence_: '2027-01-08', monedas_: 50, ...o })
  await expect(r({})).rejects.toThrow('No te alcanzan')
  await expect(r({ a_quien: a.id })).rejects.toThrow('alguien más')
  await expect(r({ monedas_: -50 })).rejects.toThrow('50 en 50')
  await expect(r({ monedas_: 75 })).rejects.toThrow('50 en 50')
  await expect(r({ vence_: '2027-01-03' })).rejects.toThrow('dos semanas')
})

test('un ataque nunca puede acabar una racha', async () => {
  const { g: [a, b, c], usa, ponHora, db } = await conCartas({ 0: ['robo', 'peso', 'mordida'], 1: ['salvar', 'peso'] })
  await c.vale(await b.foto())
  for (const [i, carta] of ['robo', 'peso', 'mordida'].entries()) {
    await ponHora(['2027-01-05', '2027-01-11', '2027-01-18'][i] + 'T09:00')
    await db.query('update juego.semanas set dias = 1')
    const antes = (await b.meta()).racha
    await usa(0, carta, 1, carta === 'peso' ? 'Cantando' : null)
    expect((await b.meta()).racha).toBe(antes)
    await c.vale(await b.foto(), false)
    expect((await b.meta()).racha).toBe(antes + 1)
  }
  expect((await b.estado()).cartas.salvar).toBe(1)
  expect(a.id).not.toBe(b.id)
})
