import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { constancia, grupoDe, type J } from './juego'

const comun = async (p: J) => (await p.estado()).comunes[0]

async function conComun(n = 3) {
  const j = await grupoDe(n)
  await j.g[0].llama('proponer_comun', { titulo_: 'Sin refresco' })
  const c = await comun(j.g[0])
  for (const p of j.g.slice(1)) await p.llama('entrar_comun', { comun_: c.id })
  await j.ponHora('2027-01-11T20:00')
  const dice = (i: number, cumplio_: boolean) => j.g[i].llama('responder_comun', { comun_: c.id, cumplio_ })
  return { ...j, id: c.id as string, dice }
}

test('racha de todos: arranca el lunes y sube cuando cumplen todos', async () => {
  const { g, dice } = await conComun()
  expect(await comun(g[0])).toMatchObject({ estado: 'activa', dias: 0, vidas: 3 })
  await dice(0, true)
  await dice(1, true)
  expect((await comun(g[0])).dias).toBe(0)
  await dice(2, true)
  expect((await comun(g[0])).dias).toBe(1)
  await expect(dice(2, true)).rejects.toThrow('Ya contestaste')
})

test('caer cuesta una vida, no dice quién fue, y la tercera la rompe', async () => {
  const { g, dice, ponHora, id } = await conComun()
  await dice(1, false)
  const visto = await comun(g[0])
  expect(visto).toMatchObject({ vidas: 2, dias: 0, cayo_alguien: true, estado: 'activa', mia: null })
  expect(JSON.stringify(visto)).not.toContain('cumplio')
  expect(visto.cuantos).toBe(1)
  expect(visto).not.toHaveProperty('contestaron') // si se supiera quién contestó, se sabría quién cayó
  await ponHora('2027-01-12T20:00')
  await dice(1, false)
  await ponHora('2027-01-13T20:00')
  await dice(0, false)
  expect((await comun(g[0])).estado).toBe('rota')
  await g[2].llama('reiniciar_comun', { comun_: id })
  expect(await comun(g[0])).toMatchObject({ estado: 'activa', vidas: 3, dias: 0 })
})

test('no contestar no quita vida; siete limpios regresan una y pagan 50', async () => {
  const { g, dice, ponHora } = await conComun()
  await dice(0, false)
  for (let d = 12; d <= 18; d++) {
    await ponHora(`2027-01-${d}T20:00`)
    for (const i of [0, 1, 2]) await dice(i, true)
  }
  expect(await comun(g[0])).toMatchObject({ dias: 7, vidas: 3 })
  expect((await g[1].estado()).monedas).toBe(50)
  await ponHora('2027-01-25T20:00')
  expect(await comun(g[0])).toMatchObject({ dias: 7, vidas: 3 })
})

test('cierre del mes: votan, gana y recibe la carta que más le regalaron', async () => {
  const { g: [a, b, c], ponHora } = await grupoDe(3)
  const vota = (p: J, q: J, carta_: string) => p.llama('votar_mes', { a_quien: q.id, carta_ })
  expect((await a.estado()).cierre).toBeNull()
  await expect(vota(a, b, 'salvar')).rejects.toThrow('cerrada')
  await ponHora('2027-02-01T09:00')
  expect((await a.estado()).cierre).toMatchObject({ mes: 0, desde: '2027-01-04', hasta: '2027-01-31' })
  await expect(vota(a, a, 'salvar')).rejects.toThrow('alguien más')
  await vota(a, b, 'peso')
  await vota(c, b, 'peso')
  expect((await a.estado()).cierre.gano).toBeNull()
  await vota(b, c, 'salvar')
  expect((await a.estado()).cierre.gano).toMatchObject({ quien: b.id, carta: 'peso', votos: 2 })
  expect((await b.estado()).cartas).toEqual({ peso: 1 })
  await expect(vota(a, c, 'salvar')).rejects.toThrow('cerrada')
})

test('ayuda del mes: una por persona y le llega a quien la necesita', async () => {
  const { g: [a, b], ponHora, db } = await grupoDe(2)
  await ponHora('2027-02-01T09:00')
  const ayuda = (como_: string, texto_: string | null = null) => a.llama('ayudar', { a_quien: b.id, como_, texto_ })
  await expect(ayuda('carta')).rejects.toThrow('No tienes cartas que salvan')
  await db.query(`select juego.da_carta($1, 'extra')`, [a.id])
  await ayuda('carta')
  expect((await b.estado()).cartas).toEqual({ extra: 1 })
  expect((await b.estado()).cierre.para_mi).toMatchObject([{ de: a.id, como: 'carta' }])
  await expect(ayuda('lunes')).rejects.toThrow('Ya ayudaste')
})

test('con la llave personal se entra desde otro celular', async () => {
  const { g: [a], llave, persona } = await grupoDe(2)
  const otro = persona()
  expect(await otro.estado()).toBeNull()
  await expect(otro.llama('recuperar', { llave_: 'AAAA' })).rejects.toThrow('no existe')
  await otro.llama('recuperar', { llave_: llave.toLowerCase().replace(/(.{4})/g, '$1-') })
  expect((await otro.estado()).yo).toBe(a.id)
})

test('los mismos límites para todos: 12 personas, nombres únicos, datos completos', async () => {
  const { codigo, persona } = await grupoDe(12)
  const x = persona()
  const entra = (nombre: string, metas: J[] = [constancia()]) => x.llama('entrar', { codigo_: codigo, datos: { nombre, metas } })
  await expect(entra('Zoe')).rejects.toThrow('12 personas')
  const chico = await grupoDe(1)
  const y = chico.persona()
  const e2 = (nombre: string, metas: J[] = [constancia()]) => y.llama('entrar', { codigo_: chico.codigo, datos: { nombre, metas } })
  await expect(e2('ana')).rejects.toThrow('ese nombre')
  await expect(e2('Bob', [])).rejects.toThrow('al menos una meta')
  await expect(e2('Bob', [constancia(9)])).rejects.toThrow('entre 1 y 7')
  await expect(y.llama('entrar', { codigo_: 'NOEXISTE', datos: { nombre: 'Bob', metas: [constancia()] } })).rejects.toThrow('no existe')
})

test('otro grupo no ve ni toca nada', async () => {
  const { g: [a, b], persona, db } = await grupoDe(2)
  const z = persona()
  await z.llama('crear_grupo', { grupo: 'Otros', datos: { nombre: 'Zoe', metas: [constancia()] } })
  await z.prepara()
  const f = await a.foto()
  await expect(z.vale(f)).rejects.toThrow('ya no está')
  await expect(z.llama('mandar_recado', { a_quien: b.id, texto_: 'hola' })).rejects.toThrow('tu grupo')
  await expect(z.llama('subir_foto', { tipo_: 'meta', ref_: (await a.meta()).id, archivo_: `${z.grupo}/${z.id}/${randomUUID()}.jpg` })).rejects.toThrow('no es tuya')
  await expect(z.llama('subir_foto', { tipo_: 'meta', ref_: (await z.meta()).id, archivo_: `${a.grupo}/${a.id}/${randomUUID()}.jpg` })).rejects.toThrow('inválido')
  expect(await z.llama('borrar_foto', { foto_: f })).toBeNull()
  expect(JSON.stringify(await z.estado())).not.toContain(a.id)
  const ve = (p: J, ruta: string, solo: boolean) => p.llama('mi_carpeta', { archivo_: ruta, solo_mia: solo })
  expect(await ve(b, `${a.grupo}/${a.id}/x.jpg`, false)).toBe(true)
  expect(await ve(b, `${a.grupo}/${a.id}/x.jpg`, true)).toBe(false)
  expect(await ve(z, `${a.grupo}/${a.id}/x.jpg`, false)).toBe(false)
  expect(db).toBeTruthy()
})

test('nadie entra directo a las tablas ni a las funciones internas', async () => {
  const { g: [a], db } = await grupoDe(1)
  const como = (rol: string, sql: string) => db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`)
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [a.uid])
    return tx.query(sql)
  })
  await expect(como('authenticated', 'select * from juego.monedas')).rejects.toThrow('permission denied')
  await expect(como('authenticated', `select juego.paga('${a.id}', 9999, 'trampa')`)).rejects.toThrow('permission denied')
  await expect(como('authenticated', `update juego.reloj set ajuste = '9 days'`)).rejects.toThrow('permission denied')
  await expect(como('anon', 'select public.estado()')).rejects.toThrow('permission denied')
  await expect(como('anon', `select public.invitacion('X')`)).rejects.toThrow('permission denied')
})

test('borrarse quita todo lo suyo y no deja monedas atoradas', async () => {
  const { g: [a, b], db } = await grupoDe(2)
  await db.query(`select juego.paga($1, 100, 'prueba')`, [a.id])
  await a.llama('retar', { a_quien: b.id, texto_: 'Corre 5 km', vence_: '2027-01-08', monedas_: 100 })
  await b.foto()
  await b.llama('borrarme')
  const e = await a.estado()
  expect(e.monedas).toBe(100)
  expect(e.gente).toHaveLength(1)
  expect(e.fotos).toHaveLength(0)
  expect(await b.estado()).toBeNull()
  await a.llama('borrarme')
  expect((await db.query('select 1 from juego.grupos')).rows).toHaveLength(0)
})

test('si alguien se sale de la racha de todos, el día se cierra con los que quedan', async () => {
  const { g, dice, id } = await conComun()
  await dice(0, true)
  await dice(1, true)
  await g[2].llama('salir_comun', { comun_: id })
  expect((await comun(g[0])).dias).toBe(1)
  await g[0].llama('salir_comun', { comun_: id })
  await g[1].llama('salir_comun', { comun_: id })
  expect((await g[0].estado()).comunes).toEqual([])
})

test('quien entra a media racha empieza mañana, y las propuestas sin votos se van', async () => {
  const j = await grupoDe(4)
  const [a, b, c, d] = j.g
  await a.llama('proponer_comun', { titulo_: 'Sin refresco' })
  await a.llama('proponer_comun', { titulo_: 'Sin pan' })
  expect((await a.estado()).comunes.map((x: J) => x.titulo)).toEqual(['Sin pan'])
  const id = (await a.estado()).comunes[0].id
  await b.llama('entrar_comun', { comun_: id })
  await d.llama('entrar_comun', { comun_: id })
  await j.ponHora('2027-01-11T20:00')
  await c.llama('entrar_comun', { comun_: id })
  expect((await comun(a)).empiezan_manana).toEqual([c.id])
  await a.llama('responder_comun', { comun_: id, cumplio_: true })
  await b.llama('responder_comun', { comun_: id, cumplio_: true })
  await d.llama('responder_comun', { comun_: id, cumplio_: true })
  expect((await comun(a)).dias).toBe(1)
})
