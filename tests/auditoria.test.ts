// Lo que encontró la revisión independiente del 2026-12-26. Cada prueba cuida que no regrese.
import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { constancia, grupoDe, largo, type J } from './juego'

const rescate = async (p: J) => (await p.estado()).rescates[0]

/** Ana lleva 2 y el sábado ya no alcanza sus 5. */
async function enPeligro(metas: J[] = [constancia(5)]) {
  const j = await grupoDe(3, [metas, [constancia(1)], [constancia(1)]])
  const [a, b] = j.g
  await b.vale(await a.foto())
  await j.ponHora('2027-01-05T09:00')
  await b.vale(await a.foto())
  await j.ponHora('2027-01-09T08:00')
  return j
}
async function conCondicion(j: J, id: string) {
  const [a, b, c] = j.g
  await b.llama('proponer', { rescate_: id, texto_: 'Corre 3 km' })
  const r = (await a.estado()).rescates.find((x: J) => x.id === id)
  await c.llama('votar', { propuesta_: r.propuestas[0].id })
}

test('rechazar tarde no tumba la racha: hay hasta el mediodía siguiente', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(1)], [constancia(1)]])
  await b.vale(await a.foto())
  await ponHora('2027-01-17T20:00') // domingo de la segunda semana
  const f = await a.foto()
  await ponHora('2027-01-18T13:00')
  await b.otra(f)
  expect((await a.meta()).abierto).toMatchObject({ dia: '2027-01-17' })
  await ponHora('2027-01-19T11:00')
  expect(await rescate(a)).toBeUndefined()
  await b.vale(await a.foto())
  expect((await a.meta()).semanas.find((s: J) => s.lunes === '2027-01-11').estado).toBe('cumplida')
  expect((await a.meta()).racha).toBe(2)
})

test('si no la repone a tiempo, entonces sí queda en peligro', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[constancia(1)], [constancia(1)]])
  await b.vale(await a.foto())
  await ponHora('2027-01-17T20:00')
  const f = await a.foto()
  await ponHora('2027-01-18T13:00')
  await b.otra(f)
  await ponHora('2027-01-19T12:01')
  expect(await rescate(a)).toMatchObject({ estado: 'votando', lunes: '2027-01-11' })
})

test('una prueba de rescate rechazada a las 23:58 se puede reponer en la mañana', async () => {
  const j = await enPeligro()
  const [a, b] = j.g
  const { id } = await rescate(a)
  await conCondicion(j, id)
  await a.llama('responder_rescate', { rescate_: id, acepta: true })
  const f = await a.sube('rescate', id)
  await j.ponHora('2027-01-09T23:58')
  await b.otra(f)
  await j.ponHora('2027-01-10T10:00')
  expect(await rescate(a)).toMatchObject({ estado: 'aceptado' })
  await b.vale(await a.sube('rescate', id))
  expect((await a.meta()).racha).toBe(2)
})

test('un rescate por mes aunque se caigan dos metas el mismo día', async () => {
  const j = await grupoDe(3, [[constancia(1), largo()], [constancia(1)], [constancia(1)]])
  const [a, b] = j.g
  await b.vale(await a.foto())
  await b.vale(await a.foto('largo'))
  await j.ponHora('2027-01-18T09:00')
  const dos = (await a.estado()).rescates
  expect(dos.map((r: J) => r.estado)).toEqual(['votando', 'votando'])
  for (const r of dos) await conCondicion(j, r.id)
  await a.llama('responder_rescate', { rescate_: dos[0].id, acepta: true })
  const otra = (await a.estado()).rescates.find((r: J) => r.id === dos[1].id)
  expect(otra.estado).toBe('solo_carta')
  await expect(a.llama('responder_rescate', { rescate_: dos[1].id, acepta: true })).rejects.toThrow('Todavía no hay condición')
})

test('salvarse con carta no gasta el rescate del mes', async () => {
  const j = await enPeligro()
  const [a] = j.g
  const { id } = await rescate(a)
  await conCondicion(j, id)
  await a.llama('responder_rescate', { rescate_: id, acepta: true })
  await j.db.query(`select juego.da_carta($1, 'salvar')`, [a.id])
  await a.llama('usar_carta', { carta_: 'salvar', a_quien: null, texto_: id })
  await j.ponHora('2027-01-14T09:00')
  expect(await rescate(a)).toMatchObject({ estado: 'votando' })
})

test('contestar en blanco no quema monedas ni acepta nada', async () => {
  const { g: [a, b], db } = await grupoDe(2)
  await db.query(`select juego.paga($1, 200, 'prueba')`, [a.id])
  await a.llama('retar', { a_quien: b.id, texto_: 'Corre 5 km', vence_: '2027-01-08', monedas_: 200 })
  const { id } = (await b.estado()).retos[0]
  await expect(b.llama('responder_reto', { reto_: id, acepta: null })).rejects.toThrow('Falta tu respuesta')
  expect((await b.estado()).retos[0].estado).toBe('lanzado')
  const f = await a.foto()
  await expect(b.llama('validar', { foto_: f, vale_: null, estampa_: null, x_: null, y_: null, peso_ok_: null })).rejects.toThrow('Falta tu respuesta')
})

test('una foto borrada antes de validarse no cuenta ni paga, y se puede subir otra', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2)
  const f = await a.foto()
  await a.llama('borrar_foto', { foto_: f })
  expect((await a.estado()).fotos).toHaveLength(0)
  const g = await a.foto()
  await b.vale(g)
  await ponHora('2027-01-05T10:00')
  expect(await a.estado()).toMatchObject({ monedas: 50 })
})

test('con almacén de verdad, solo cuenta una foto que sí está guardada', async () => {
  const { g: [a], ponHora, db } = await grupoDe(2)
  await db.exec('create schema storage; create table storage.objects (bucket_id text, name text)')
  const ruta = `${a.grupo}/${a.id}/${randomUUID()}.jpg`
  const sube = async () => a.llama('subir_foto', { tipo_: 'meta', ref_: (await a.meta()).id, archivo_: ruta })
  await expect(sube()).rejects.toThrow('no llegó completa')
  await db.query(`insert into storage.objects values ('fotos', $1)`, [ruta])
  await sube()
  await db.exec('delete from storage.objects')
  await ponHora('2027-01-05T10:00')
  expect(await a.estado()).toMatchObject({ monedas: 0, fotos: [] })
})

test('las rutas raras y los textos enormes no entran', async () => {
  const { g: [a], codigo, persona } = await grupoDe(2)
  for (const mala of ['x.jpg', '../otro.jpg', `${randomUUID()}.jpg${'a'.repeat(9000)}`, `${randomUUID()}/${randomUUID()}.jpg`])
    await expect(a.llama('poner_avatar', { archivo_: `${a.grupo}/${a.id}/${mala}` })).rejects.toThrow('inválido')
  const z = persona()
  await z.llama('entrar', { codigo_: codigo, datos: { nombre: 'Zoe', frenos: Array(5000).fill('suelto'), metas: [constancia()] } })
  expect((await z.yo()).frenos).toEqual(['suelto'])
})

test('nadie entra con el nombre de otro escondiendo letras invisibles', async () => {
  const { codigo, persona } = await grupoDe(2)
  const z = persona()
  const entra = (nombre: string) => z.llama('entrar', { codigo_: codigo, datos: { nombre, metas: [constancia()] } })
  await expect(entra('Be\u200bto')).rejects.toThrow('ese nombre')
  await expect(entra('\u2060\u3164')).rejects.toThrow('Falta tu nombre')
  await entra('Beta')
})

test('subir cada ocho días sin perder semana no es regresar', async () => {
  const { g: [a, b], ponHora } = await grupoDe(2, [[largo()], [constancia(1)]])
  for (const d of ['2027-01-04', '2027-01-12', '2027-01-20', '2027-01-28']) {
    await ponHora(`${d}T09:00`)
    await b.vale(await a.foto('largo'))
  }
  expect((await a.estado()).paquetes.map((p: J) => p.motivo)).not.toContain('regreso')
})

test('el mejor del mes no lo decide un solo voto', async () => {
  const { g: [a, b, c], ponHora } = await grupoDe(4)
  await ponHora('2027-02-05T09:00')
  await a.llama('votar_mes', { a_quien: b.id, carta_: 'peso' })
  expect((await a.estado()).cierre.gano).toBeNull()
  await c.llama('votar_mes', { a_quien: b.id, carta_: 'peso' })
  expect((await a.estado()).cierre.gano).toMatchObject({ quien: b.id })
})

test('la llave nueva cierra los otros aparatos', async () => {
  const { g: [a], llave, persona } = await grupoDe(2)
  const viejo = persona()
  await viejo.llama('recuperar', { llave_: llave })
  expect(await viejo.estado()).not.toBeNull()
  await a.llama('nueva_llave')
  expect(await viejo.estado()).toBeNull()
  expect(await a.estado()).not.toBeNull()
})

test('sacar a alguien pide más de la mitad de los demás y cambia el código', async () => {
  const { g: [a, b, c, d, e], codigo } = await grupoDe(5)
  const vota = (p: J, quiero = true) => p.llama('sacar', { a_quien: e.id, quiero })
  expect(await vota(a)).toBe(false)
  expect(await vota(a)).toBe(false) // votar dos veces es un solo voto
  expect(await vota(b)).toBe(false)
  expect((await c.estado()).fuera).toEqual([{ para: e.id, votos: 2, mio: false }])
  expect((await e.estado()).fuera).toEqual([])
  expect(await vota(b, false)).toBe(false)
  expect(await vota(c)).toBe(false)
  expect(await vota(d)).toBe(true)
  expect(await e.estado()).toBeNull()
  expect((await a.estado()).gente).toHaveLength(4)
  expect((await a.estado()).grupo.codigo).not.toBe(codigo)
  const quita = (p: J, dueno: string) => p.llama('puedo_quitar', { archivo_: `${a.grupo}/${dueno}/x.jpg` })
  expect(await quita(a, e.id)).toBe(true) // sus fotos huérfanas
  expect(await quita(a, b.id)).toBe(false)
  expect(await quita(e, e.id)).toBe(false)
})

test('salirse después de caer no borra que alguien cayó, y entre dos no arranca', async () => {
  const j = await grupoDe(4)
  await j.g[0].llama('proponer_comun', { titulo_: 'Sin refresco' })
  const { id } = (await j.g[0].estado()).comunes[0]
  await j.g[1].llama('entrar_comun', { comun_: id })
  await j.ponHora('2027-01-11T20:00')
  expect((await j.g[0].estado()).comunes[0].estado).toBe('propuesta')
  await j.g[3].llama('entrar_comun', { comun_: id })
  expect((await j.g[0].estado()).comunes[0].estado).toBe('activa')
  await j.g[3].llama('responder_comun', { comun_: id, cumplio_: false })
  await j.g[3].llama('borrarme')
  for (const p of j.g.slice(0, 2)) await p.llama('responder_comun', { comun_: id, cumplio_: true })
  expect((await j.g[0].estado()).comunes[0]).toMatchObject({ cayo_alguien: true, dias: 0, vidas: 2 })
})
