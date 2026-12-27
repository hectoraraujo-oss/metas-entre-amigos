import { expect, test } from 'vitest'
import { grupoDe } from './juego'

test('se arma un grupo, alguien sube foto y se la validan', async () => {
  const { g: [a, b] } = await grupoDe(2)
  await b.vale(await a.foto())
  expect((await a.estado()).monedas).toBe(50)
  expect((await a.meta()).racha).toBe(1)
})
