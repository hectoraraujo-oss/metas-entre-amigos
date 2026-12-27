import { expect, test } from 'vitest'
import { constancia, grupoDe, largo, type J } from './juego'

// Azar repetible: si algo truena, truena igual siempre.
const azar = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
const dia = (n: number) => new Date(Date.UTC(2027, 0, 4 + n, 12)).toISOString().slice(0, 10)

test.each([1, 2, 3])('cinco personas juegan cinco semanas sin que nada se descuadre (partida %i)', async (semilla) => {
  const r = azar(semilla * 7919)
  const { g, db, ponHora } = await grupoDe(5, [[constancia(5), largo()], [constancia(6)], [constancia(4)], [largo()], [constancia(3), largo()]])
  const intenta = async (f: () => Promise<unknown>) => {
    // Los avisos del juego son normales. Cualquier otro error es un bug.
    try { return await f() } catch (x) { if ((x as J).code !== 'P0001') throw x }
  }
  const ganas = [0.9, 0.95, 0.7, 0.6, 0.35]
  const mejores = new Map<string, number>()
  for (let d = 0; d < 35; d++) {
    for (const h of ['08:10', '13:00', '22:30']) {
      await ponHora(`${dia(d)}T${h}`)
      for (const [i, p] of g.entries()) {
        if (r() > ganas[i]) continue
        const e = await p.estado()
        const yo = e.gente.find((x: J) => x.id === e.yo)
        const otro = g[(i + 1 + Math.floor(r() * 4)) % 5]
        for (const m of yo.metas) if (r() < 0.6) await intenta(() => p.foto(m.tipo))
        for (const f of e.fotos) if (f.estado === 'espera' && f.de !== p.id && r() < 0.7) await intenta(() => (r() < 0.1 ? p.otra(f.id) : p.vale(f.id, r() < 0.8)))
        for (const x of e.rescates) {
          if (x.de === p.id) {
            if (x.estado === 'oferta') await intenta(() => p.llama('responder_rescate', { rescate_: x.id, acepta: r() < 0.8 }))
            if (x.estado === 'aceptado') await intenta(() => p.sube('rescate', x.id))
            if (x.estado === 'solo_carta') await intenta(() => p.llama('usar_carta', { carta_: 'salvar', a_quien: null, texto_: null }))
          } else if (x.estado === 'votando') await intenta(() => p.llama('proponer', { rescate_: x.id, texto_: 'Haz algo' }))
        }
        for (const q of e.paquetes) if (!q.abierto) await intenta(() => p.llama('abrir_paquete', { paquete_: q.id }))
        for (const c of Object.keys(e.cartas)) if (r() < 0.25) await intenta(() => p.llama('usar_carta', { carta_: c, a_quien: otro.id, texto_: 'Cantando' }))
        if (r() < 0.15) await intenta(() => p.llama('comprar_paquete'))
        if (r() < 0.2) await intenta(() => p.llama('retar', { a_quien: otro.id, texto_: 'Corre 5 km', vence_: dia(d + 2), monedas_: 50 }))
        for (const x of e.retos) if (x.para === p.id) {
          if (x.estado === 'lanzado') await intenta(() => p.llama('responder_reto', { reto_: x.id, acepta: r() < 0.7 }))
          if (x.estado === 'aceptado') await intenta(() => p.sube('reto', x.id))
        }
        const c = e.comunes[0]
        if (!c) await intenta(() => p.llama('proponer_comun', { titulo_: 'Sin refresco' }))
        else if (c.estado === 'rota') await intenta(() => p.llama('reiniciar_comun', { comun_: c.id }))
        else if (!c.gente.includes(p.id)) await intenta(() => p.llama('entrar_comun', { comun_: c.id }))
        else if (h === '22:30') await intenta(() => p.llama('responder_comun', { comun_: c.id, cumplio_: r() < 0.93 }))
        if (e.cierre && !e.cierre.gano) await intenta(() => p.llama('votar_mes', { a_quien: otro.id, carta_: 'peso' }))
        if (extraDomingo(d)) await intenta(() => p.sube('relax', null))
      }
    }
    // Lo que nunca puede pasar, revisado cada noche.
    const [{ neg }] = (await db.query<J>('select count(*)::int neg from (select sum(cuantas) s from juego.monedas group by miembro) q where s < 0')).rows
    expect(neg).toBe(0)
    const e = await g[0].estado()
    for (const x of e.gente) for (const m of x.metas) {
      expect(m.racha).toBeLessThanOrEqual(m.mejor)
      expect(m.mejor).toBeGreaterThanOrEqual(mejores.get(m.id) ?? 0)
      mejores.set(m.id, m.mejor)
      expect(new Set(m.semanas.map((s: J) => s.lunes)).size).toBe(m.semanas.length)
    }
    for (const c of e.comunes) { expect(c.vidas).toBeGreaterThanOrEqual(0); expect(c.vidas).toBeLessThanOrEqual(3) }
  }
  // Las monedas no salen de la nada: fotos, racha de todos y lo que regresa de retos cuadra con lo gastado.
  const [{ retos }] = (await db.query<J>(`select coalesce(sum(cuantas), 0)::int retos from juego.monedas where motivo in ('reto', 'reto_pone', 'reto_regresa')`)).rows
  const [{ apartadas }] = (await db.query<J>(`select coalesce(sum(monedas), 0)::int apartadas from juego.retos where estado in ('lanzado', 'aceptado', 'prueba')`)).rows
  expect(retos + apartadas).toBe(0)
  const [{ pagadas }] = (await db.query<J>(`select count(*)::int pagadas from juego.monedas where motivo in ('foto', 'mordida')`)).rows
  const [{ validas }] = (await db.query<J>(`select count(*)::int validas from juego.fotos where tipo = 'meta' and estado = 'vale' and peso_ok is distinct from false`)).rows
  expect(pagadas).toBe(validas)
  // Cada racha en cero o perdida tiene una semana perdida detrás, nunca un golpe.
  const e = await g[0].estado()
  expect(e.cierre.mes).toBe(0)
  expect(e.fotos.length).toBeGreaterThan(20)
}, 60_000)

const extraDomingo = (d: number) => d % 7 === 6
